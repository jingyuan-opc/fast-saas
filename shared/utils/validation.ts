import { z } from 'zod'

// Common validation patterns
export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  password: /^.{8,30}$/,
  nickname: /^[a-zA-Z0-9_-]{2,50}$/
} as const

// Email validation schema
export const emailSchema = z.string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')

// Password validation schema
export const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(30, 'Password must not exceed 30 characters')
  .refine(
    (password) => validatePasswordComplexity(password).isValid,
    'Password must contain at least two types of characters (lowercase, uppercase, numbers, or special characters)'
  )

// Nickname validation schema
export const nicknameSchema = z.string()
  .min(2, 'Nickname must be at least 2 characters')
  .max(20, 'Nickname must not exceed 20 characters')

// User registration schema
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  nickname: nicknameSchema.optional()
})

// User login schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional()
})

// Email verification schema
export const emailVerificationSchema = z.object({
   email: emailSchema,
  token: z.string().min(6, 'Verification token is required')
})

// Password reset request schema
export const emailValidateSchema = z.object({
  email: emailSchema
})

// Password reset schema (using token)
export const passwordResetTokenSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: passwordSchema
})

// Password reset schema (using email and verification code)
export const passwordResetCodeSchema = z.object({
  email: emailSchema,
  code: z.string().length(6, 'Verification code must be 6 digits'),
  newPassword: passwordSchema
})

// User profile update schema
export const userUpdateSchema = z.object({
  nickname: nicknameSchema.optional(),
  avatar: z.string().url('Avatar must be a valid URL').optional()
})

// User profile update schema
export const profileUpdateSchema = z.object({
  nickname: nicknameSchema.optional(),
  avatar: z.string().url('Avatar must be a valid URL').optional()
})

// Password change schema
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema
})

export const templateFormSchema = z.object({
  name: z.string().min(1, '模板名称不能为空').max(255, '模板名称不能超过255个字符'),
  nameEn: z.string().max(255, '英文模板名称不能超过255个字符'),
  categoryId: z.number().int().positive('请选择分类'),
  businessType: z.string().max(100, '业务类型不能超过100个字符').optional(),
  creditsRequired: z.number().int().min(1, '所需积分至少为1'),
  maxOutputImages: z.number().int().min(1, '最大输出图片数至少为1').max(10, '最大输出图片数不能超过10'),
  isRecommended: z.enum(['yes', 'no']),
  status: z.enum(['enabled', 'disabled']).optional(),
  //建议不超过300个汉字或600个英文单词。字数过多信息容易分散，模型可能因此忽略细节，只关注重点，造成图片缺失部分元素。
  promptZh: z.string().min(10, '中文提示词不能少于10个字符').max(300, '中文提示词不能超过300个字符'),
  promptEn: z.string().max(600, '英文提示词不能超过600个字符').optional(),
  previewImages: z.array(z.string().url('预览图片必须是有效URL')).optional(),
  referenceImages: z.array(z.string().url('参考图片必须是有效URL')).optional(),
  modelParams: z.object({
    provider: z.string().optional(),
    model: z.string().optional(),
    size: z.string().optional(),
    //相同的请求下，模型收到不同的seed值，如：不指定seed值或令seed取值为-1（会使用随机数替代）、或手动变更seed值，将生成不同的结果。
    //相同的请求下，模型收到相同的seed值，会生成类似的结果，但不保证完全一致。
    seed: z.number().int().min(-1).optional()
  }).optional()
})


/**
 * Validate data against schema
 */
export function validate<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean
  data?: T
  errors?: string[]
} {
  try {
    const result = schema.parse(data)
    return {
      success: true,
      data: result
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.issues.map(err => `${err.path.join('.')}: ${err.message}`)
      }
    }
    return {
      success: false,
      errors: ['Validation failed']
    }
  }
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  return patterns.email.test(email)
}

/**
 * Validate password complexity - at least two types of characters
 */
export function validatePasswordComplexity(password: string): {
  isValid: boolean
  types: string[]
} {
  const types: string[] = []
  
  if (/[a-z]/.test(password)) {
    types.push('lowercase')
  }
  
  if (/[A-Z]/.test(password)) {
    types.push('uppercase')
  }
  
  if (/[0-9]/.test(password)) {
    types.push('numbers')
  }
  
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    types.push('special')
  }
  
  return {
    isValid: types.length >= 2,
    types
  }
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): {
  isValid: boolean
  score: number
  feedback: string[]
} {
  const feedback: string[] = []
  let score = 0
  
  if (password.length >= 8) {
    score += 1
  } else {
    feedback.push('Password is too short')
  }
  
  if (password.length >= 12) {
    score += 1
  }
  
  if (/[a-z]/.test(password)) {
    score += 1
  } else {
    feedback.push('Add lowercase letters')
  }
  
  if (/[A-Z]/.test(password)) {
    score += 1
  } else {
    feedback.push('Add uppercase letters')
  }
  
  if (/[0-9]/.test(password)) {
    score += 1
  } else {
    feedback.push('Add numbers')
  }
  
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    score += 1
  } else {
    feedback.push('Add special characters')
  }
  
  return {
    isValid: score >= 2,
    score,
    feedback
  }
}

/**
 * Sanitize string input
 */
export function sanitizeString(input: string): string {
  return input.trim().replace(/[<>'"]/g, '')
}

/**
 * Validate URL
 */
export function validateUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

/**
 * Validate pagination params
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20)
})

/**
 * Validate OAuth provider
 */
export const oauthProviderSchema = z.enum(['google', 'github'])

// Export all schemas for easy access
export const schemas = {
  email: emailSchema,
  password: passwordSchema,
  nickname: nicknameSchema,
  register: registerSchema,
  login: loginSchema,
  emailVerification: emailVerificationSchema,
  passwordResetRequest: emailValidateSchema,
  passwordResetToken: passwordResetTokenSchema,
  passwordResetCode: passwordResetCodeSchema,
  userUpdate: userUpdateSchema,
  profileUpdate: profileUpdateSchema,
  passwordChange: passwordChangeSchema,
  pagination: paginationSchema,
  oauthProvider: oauthProviderSchema
}
