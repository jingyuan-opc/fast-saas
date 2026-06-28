/**
 * Email Service
 * Handles email sending functionality using Nodemailer and SMTP
 * Supports email verification codes, password reset codes, and notifications
 */

import nodemailer from 'nodemailer'
import { logger } from '@@/server/utils/logger'



// Email service configuration
export interface EmailConfig {
  host: string
  port: number
  secure: boolean // true for 465, false for other ports
  auth: {
    user: string
    pass: string
  }
  from: {
    name: string
    address: string
  }
}

// Email template types
export interface EmailTemplate {
  to: string
  subject: string
  html: string
  text?: string
}

// Verification code email data
export interface VerificationCodeEmailData {
  to: string
  code: string
  type: 'register' | 'password_reset'
  expiresIn?: number // in minutes
}

/**
 * Email service class
 * Implements email sending with SMTP transport
 */
export class EmailService {
  private transporter: nodemailer.Transporter | null = null
  private config: EmailConfig | null = null
  private isInitialized = false

  constructor() {
    // Do not initialize transporter in constructor - use lazy initialization
    // This prevents creating connections during build/prerender
  }

  /**
   * Initialize email transporter with configuration
   * Only initializes if not already initialized and not in build/prerender environment
   */
  private initializeTransporter(): void {
    if (this.isInitialized) return

    // Check if we're in a build/prerender environment
    if (process.env.NODE_ENV === 'prerender') {
      logger.warn('Email service not initialized in build/prerender environment')
      return
    }
    try {
      // Get configuration from environment variables
      this.config = this.getEmailConfig()

      if (!this.config) {
        logger.warn('Email service not configured. Email sending will be disabled.')
        return
      }
      logger.info('email config:', this.config)

      // Create transporter
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: this.config.auth,
        // Add connection pooling and timeout settings
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        connectionTimeout: 10000, // 10 seconds
        greetingTimeout: 20000, // 20 seconds
        socketTimeout: 20000, // 20 seconds
      })

      this.isInitialized = true
      logger.info('Email service initialized successfully')

      // Verify connection
      this.verifyConnection().catch(error => {
        logger.error('Email service connection verification failed:', error)
      })

    } catch (error) {
      logger.error('Failed to initialize email service:', error)
      this.isInitialized = false
    }
  }

  /**
   * Get email configuration from environment variables
   */
  private getEmailConfig(): EmailConfig | null {
    const host = process.env.SMTP_HOST
    const port = parseInt(process.env.SMTP_PORT || '587')
    const user = process.env.SMTP_USER
    const pass = process.env.SMTP_PASS
    const fromName = process.env.APP_NAME || 'Nuxt SaaS'
    const fromEmail = process.env.SMTP_USER

    // Check if required configuration is available
    if (!host || !user || !pass || !fromEmail) {
      return null
    }

    return {
      host,
      port,
      secure: port === 465, // true for 465, false for other ports
      auth: {
        user,
        pass
      },
      from: {
        name: fromName,
        address: fromEmail
      }
    }
  }

  /**
   * Verify email service connection
   */
  public async verifyConnection(): Promise<boolean> {
    // Lazy initialization
    if (!this.transporter) {
      this.initializeTransporter()
    }

    if (!this.transporter) {
      logger.warn('Email transporter not initialized')
      return false
    }

    try {
      await this.transporter.verify()
      logger.info('SMTP connection verified successfully')
      return true
    } catch (error) {
      logger.error('SMTP connection verification failed:', error)
      return false
    }
  }

  /**
   * Send email using configured transporter
   */
  async sendEmail(template: EmailTemplate): Promise<{ success: boolean; messageId?: string; error?: string }> {
    // Lazy initialization
    if (!this.isInitialized || !this.transporter || !this.config) {
      this.initializeTransporter()
    }

    // Check if email service is initialized
    if (!this.isInitialized || !this.transporter || !this.config) {
      const error = 'Email service not initialized or not configured'
      logger.warn(error)

      return { success: false, error }
    }

    try {
      const mailOptions = {
        from: `"${this.config.from.name}" <${this.config.from.address}>`,
        to: template.to,
        subject: template.subject,
        html: template.html,
        text: template.text,
        // Add headers for better deliverability
        headers: {
          'X-Mailer': 'Nodemailer',
          'X-Priority': '3',
          'X-Mailer-Priority': 'Normal'
        }
      }

      const result = await this.transporter.sendMail(mailOptions)

      // logger.info(`Email sent successfully to ${template.to}`, {
      //   messageId: result.messageId,
      //   subject: template.subject
      // })

      return { success: true, messageId: result.messageId as string }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      logger.error(`Failed to send email to ${template.to}:`, errorMessage)

      return { success: false, error: errorMessage }
    }
  }

  /**
   * Generate verification code email template
   */
  generateVerificationCodeEmail(data: VerificationCodeEmailData): EmailTemplate {
    const { to, code, type, expiresIn = 10 } = data

    // Email content based on type
    const isRegistration = type === 'register'
    const subject = isRegistration ? 'Verify your email address' : 'Reset your password'

    const html = this.generateVerificationCodeHTML(code, isRegistration, expiresIn)
    const text = this.generateVerificationCodeText(code, isRegistration, expiresIn)

    return {
      to,
      subject,
      html,
      text
    }
  }

  /**
   * Generate HTML content for verification code email
   */
  private generateVerificationCodeHTML(code: string, isRegistration: boolean, expiresIn: number): string {
    const appName = process.env.APP_NAME || 'Nuxt SaaS'

    const title = isRegistration ? 'Email Verification' : 'Password Reset'
    const description = isRegistration
      ? 'Thank you for signing up! Please use the verification code below to complete your registration.'
      : 'You requested to reset your password. Please use the verification code below to proceed.'

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 24px;
            font-weight: bold;
            color: #007bff;
            margin-bottom: 10px;
          }
          .title {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 20px;
            color: #333;
          }
          .description {
            font-size: 16px;
            margin-bottom: 30px;
            color: #666;
          }
          .code-container {
            background: #f8f9fa;
            border: 2px dashed #007bff;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            margin: 30px 0;
          }
          .code {
            font-size: 32px;
            font-weight: bold;
            letter-spacing: 3px;
            color: #007bff;
            font-family: 'Courier New', monospace;
          }
          .expires {
            font-size: 14px;
            color: #666;
            margin-top: 10px;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            font-size: 14px;
            color: #999;
            text-align: center;
          }
          .button {
            display: inline-block;
            background: #007bff;
            color: white;
            padding: 12px 30px;
            border-radius: 5px;
            text-decoration: none;
            font-weight: bold;
            margin: 20px 0;
          }
          .security-note {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">${appName}</div>
            <h1 class="title">${title}</h1>
          </div>

          <p class="description">
            ${description}
          </p>

          <div class="code-container">
            <div class="code">${code}</div>
            <div class="expires">
              This code will expire in ${expiresIn} minutes
            </div>
          </div>

          <div class="security-note">
            <strong>Security Notice:</strong>
            Never share this verification code with anyone. Our team will never ask for this code via phone or email.
          </div>

          <p>
            If you didn't request this code, you can safely ignore this email.
          </p>

          <div class="footer">
            <p>This email was sent by ${appName}. If you have any questions, please contact our support team.</p>
            <p>© ${new Date().getFullYear()} ${appName}. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  }

  /**
   * Generate text content for verification code email
   */
  private generateVerificationCodeText(code: string, isRegistration: boolean, expiresIn: number): string {
    const appName = process.env.APP_NAME || 'Nuxt SaaS'
    const title = isRegistration ? 'Email Verification' : 'Password Reset'
    const description = isRegistration
      ? 'Thank you for signing up! Please use the verification code below to complete your registration.'
      : 'You requested to reset your password. Please use the verification code below to proceed.'

    return `
${title}

${description}

Your verification code is: ${code}

This code will expire in ${expiresIn} minutes.

Security Notice: Never share this verification code with anyone. Our team will never ask for this code via phone or email.

If you didn't request this code, you can safely ignore this email.

---
${appName}
Support Team
`
  }

  /**
   * Send verification code email
   */
  async sendVerificationCode(data: VerificationCodeEmailData): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const emailTemplate = this.generateVerificationCodeEmail(data)
    return this.sendEmail(emailTemplate)
  }


  /**
   * Close email service connection pool
   */
  async close(): Promise<void> {
    if (this.transporter) {
      try {
        await this.transporter.close()
        this.transporter = null
        this.isInitialized = false
        logger.info('Email service connection pool closed')
      } catch (error) {
        logger.error('Error closing email service connection pool:', error)
      }
    }
  }
}

/**
 * Singleton instance of EmailService
 */
export const emailService = new EmailService()
export default emailService