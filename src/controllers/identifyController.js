import { processIdentity } from "../services/identifyService.js";

export const identifyContact = async (req, res) => {
  const { email, phoneNumber } = req.body;
  try {
    const result = await processIdentity(email, phoneNumber);
    res.status(200).json({contact: result});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};