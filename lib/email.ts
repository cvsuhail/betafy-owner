// Email utility functions
// TODO: Replace with actual email service integration (SendGrid, AWS SES, etc.)

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send email to owner
 * This is a stub function - replace with actual email service integration
 * For now, it just logs the email details
 */
export async function sendEmailToOwner(options: EmailOptions): Promise<boolean> {
  try {
    // TODO: Replace with actual email service
    // Example with SendGrid:
    // const sgMail = require('@sendgrid/mail');
    // sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    // await sgMail.send({
    //   to: options.to,
    //   from: 'noreply@appready.app',
    //   subject: options.subject,
    //   html: options.html,
    //   text: options.text,
    // });

    // For now, just log the email details
    console.log('📧 Email would be sent:', {
      to: options.to,
      subject: options.subject,
      html: options.html,
    });

    // Simulate async email sending
    await new Promise(resolve => setTimeout(resolve, 500));

    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

/**
 * Send payment reminder email to owner
 */
export async function sendPaymentReminderEmail(
  ownerEmail: string,
  ownerName: string,
  gigName: string,
  gigAmount: number,
  gigId: string
): Promise<boolean> {
  const paymentLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://appready.app'}/gigs/${gigId}/payment`;
  
  const subject = `Payment Reminder: ${gigName}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #1a73e8 0%, #4285f4 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #1a73e8; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .amount { font-size: 24px; font-weight: bold; color: #1a73e8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Payment Reminder</h1>
        </div>
        <div class="content">
          <p>Hi ${ownerName || 'there'},</p>
          <p>This is a friendly reminder that payment is pending for your gig:</p>
          <h2>${gigName}</h2>
          <p class="amount">Amount: ₹${gigAmount.toLocaleString()}</p>
          <p>Please complete the payment to activate your gig and start testing.</p>
          <a href="${paymentLink}" class="button">Complete Payment</a>
          <p>If you have any questions, please contact our support team.</p>
          <p>Best regards,<br>The AppReady Team</p>
        </div>
      </div>
    </body>
    </html>
  `;
  const text = `
    Payment Reminder
    
    Hi ${ownerName || 'there'},
    
    This is a friendly reminder that payment is pending for your gig: ${gigName}
    Amount: ₹${gigAmount.toLocaleString()}
    
    Please complete the payment at: ${paymentLink}
    
    If you have any questions, please contact our support team.
    
    Best regards,
    The AppReady Team
  `;

  return await sendEmailToOwner({
    to: ownerEmail,
    subject,
    html,
    text,
  });
}

