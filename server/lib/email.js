export async function sendEmail(input) {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const from = process.env.SMTP_FROM || user

  if (!host || !user || !pass) {
    console.log(`[email:simulated] to=${input.to} subject="${input.subject}" (set SMTP_* to send for real)`)
    return { simulated: true }
  }

  try {
    const nodemailer = (await import('nodemailer')).default
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user, pass },
    })
    await transporter.sendMail({
      from: input.fromName ? `"${input.fromName}" <${from}>` : from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    })
    return { sent: true }
  } catch (e) {
    console.error('sendEmail failed:', e.message)
    return { error: e.message }
  }
}
