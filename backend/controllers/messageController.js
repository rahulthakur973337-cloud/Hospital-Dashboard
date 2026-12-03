import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { prisma } from "../lib/prisma.js";
import { assertEmail, assertPhone, requireFields } from "../lib/validate.js";

export const sendMessage = catchAsyncErrors(async (req, res) => {
  const body = req.body;
  requireFields(body, ["firstName", "lastName", "email", "phone", "message"]);
  assertEmail(body.email);
  assertPhone(body.phone);
  if (body.message.trim().length < 10) throw new ErrorHandler("Message should be at least 10 characters.", 400);

  await prisma.message.create({
    data: {
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email: body.email.trim().toLowerCase(),
      phone: String(body.phone).trim(),
      message: body.message.trim(),
    },
  });
  res.status(201).json({ success: true, message: "Thanks — we'll get back to you within one working day." });
});

export const listMessages = catchAsyncErrors(async (req, res) => {
  const messages = await prisma.message.findMany({ orderBy: { createdAt: "desc" } });
  res.json({ success: true, messages });
});

export const updateMessage = catchAsyncErrors(async (req, res) => {
  const message = await prisma.message.update({
    where: { id: req.params.id },
    data: { read: Boolean(req.body.read) },
  });
  res.json({ success: true, message });
});

export const deleteMessage = catchAsyncErrors(async (req, res) => {
  await prisma.message.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: "Message deleted." });
});
