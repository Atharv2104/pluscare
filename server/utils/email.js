const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  try {
    // Create a transporter
    // For production, you would use a real SMTP service (SendGrid, Mailgun, Gmail app passwords)
    // Here we use Ethereal for testing if no credentials are provided in .env
    
    let transporter;
    
    if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    } else {
      // Generate test account automatically for local development if no env vars exist
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: testAccount.user, // generated ethereal user
          pass: testAccount.pass, // generated ethereal password
        },
      });
      console.log(`[Email Setup] Using Ethereal Test Account: ${testAccount.user}`);
    }

    // Define the email options
    const mailOptions = {
      from: 'PlusCare Updates <noreply@pluscare.com>',
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html || `<p>${options.message}</p>`
    };

    // Actually send the email
    const info = await transporter.sendMail(mailOptions);
    
    // If using Ethereal, log the preview URL so the dev can see it
    if (!process.env.EMAIL_HOST) {
      console.log('--- EMAIL SENT ---');
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }
    
    return true;
  } catch (error) {
    console.error('Email could not be sent!', error);
    return false;
  }
};

module.exports = sendEmail;
