import pkg from "@prisma/client";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export const processIdentity = async (email, phoneNumber) => {
  const existingContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { email: email || undefined },
        { phoneNumber: phoneNumber || undefined },
      ],
    },
  });

  if (existingContacts.length === 0) {
    const newContact = await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: "primary",
      },
    });

    return {
      primaryContactId: newContact.id,
      emails: [newContact.email].filter(Boolean),
      phoneNumbers: [newContact.phoneNumber].filter(Boolean),
      secondaryContactIds: [],
    };
  }

  const primaryIds = new Set();

  existingContacts.forEach((contact) => {
    if (contact.linkPrecedence === "primary") {
      primaryIds.add(contact.id);
    } else if (contact.linkedId) {
      primaryIds.add(contact.linkedId);
    }
  });

  const allRelated = prisma.contact.findMany({
    where: {
      OR: [
        { id: { in: Array.from(primaryIds) } },
        { linkedId: { in: Array.from(primaryIds) } },
      ],
    },
  });

  const primaryContact = allRelated.filter((c)=> c.linkPrecedence === "primary").sort((a,b) => a.createdAt - b.createdAt)[0];

  for (const contact of allRelated) {
    if (
      contact.linkPrecedence === "primary" &&
      contact.id !== primaryContact.id
    ) {
      await prisma.contact.update({
        where: { id: contact.id },
        data: {
          linkPrecedence: "secondary",
          linkedId: primaryContact.id
        }
      });
    }
  }

  const emails = new Set(allRelated.map(c => c.email).filter(Boolean));
  const phones = new Set(allRelated.map(c => c.phoneNumber).filter(Boolean));

  if (
    (email && !emails.has(email)) ||
    (phoneNumber && !phones.has(phoneNumber))
  ) {
    await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: "secondary",
        linkedId: primaryContact.id
      }
    });
  }

  const updatedContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { id: primaryContact.id },
        { linkedId: primaryContact.id }
      ]
    }
  });

  return {
    primaryContactId: primaryContact.id,
    emails: [
      primaryContact.email,
      ...updatedContacts
        .filter(c => c.id !== primaryContact.id)
        .map(c => c.email)
        .filter(Boolean)
    ],
    phoneNumbers: [
      primaryContact.phoneNumber,
      ...updatedContacts
        .filter(c => c.id !== primaryContact.id)
        .map(c => c.phoneNumber)
        .filter(Boolean)
    ],
    secondaryContactIds: updatedContacts
      .filter(c => c.linkPrecedence === "secondary")
      .map(c => c.id)
  };
};
