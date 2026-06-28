/**
 * 日志工具
 * 基于 Winston 提供结构化日志记录功能
 */

import winston from 'winston'
import DailyRotateFile from 'winston-daily-rotate-file'

export interface LoggerConfig {
  name?: string
  level?: 'debug' | 'info' | 'warn' | 'error'
  // enableConsole?: boolean
  enableFile?: boolean
  filename?: string
  dirname?: string
  datePattern?: string
  // Daily rotate file specific options
  maxSize?: string
  maxFiles?: string

}


function createLoggerInstance(name: string, config?: LoggerConfig) {
  const loggerName = config?.name || name
  const level = config?.level || (process.env.NODE_ENV === 'development' ? 'debug' : 'info')
  const enableConsole = process.env.NODE_ENV != 'production'
  const enableFile = config?.enableFile ?? (process.env.NODE_ENV === 'production')
  const filename = config?.filename || 'api.log'
  const dirname = config?.dirname || './logs'
  const datePattern = config?.datePattern || 'YYYY-MM-DD'

  // 创建json格式日志输出格式化器
  // const customFormat = winston.format.combine(
  //   winston.format.timestamp({
  //     format: 'YYYY-MM-DD HH:mm:ss'
  //   }),
  //   winston.format.errors({ stack: true }),
  //   winston.format.json(),
  //   winston.format.printf((info) => {
  //     const { timestamp, level, message, ...meta } = info
  //     const logData = {
  //       timestamp,
  //       level: level.toUpperCase(),
  //       message,
  //       ...(Object.keys(meta).length > 0 && { data: meta })
  //     }
  //     return JSON.stringify(logData)
  //   })
  // )

  // 控制台文本格式
  const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({
      format: 'HH:mm:ss'
    }),
    winston.format.printf((info) => {
      const { timestamp, level, message, ...meta } = info
      const metaStr = Object.keys(meta).length>0 ? `${JSON.stringify(meta)}` : (info[Symbol.for("splat")] as []||[]).join(' ')
      return `【${loggerName}】${timestamp} ${level}: ${message} ${metaStr}`
    })
  )

  // 构建传输器
  const transports: winston.transport[] = []

  if (enableConsole) {
    transports.push(
      new winston.transports.Console({
        level,
        format: consoleFormat
      })
    )
  }

  if (enableFile) {
    // 确保日志目录存在（这个逻辑需要在运行时处理）
    transports.push(
      // 主日志文件 - 包含所有级别的日志
      new DailyRotateFile({
        filename: `${dirname}/${filename}-%DATE%`,
        datePattern: datePattern,
        level,
        format: consoleFormat,
        maxSize: config?.maxSize || '100m',
        maxFiles: config?.maxFiles || '14d'

      })
    )
  }

  // 创建 Winston logger 实例
  const winstonLogger = winston.createLogger({
    level,
    transports,
    // 退出时不退出进程
    exitOnError: false
  })

  return winstonLogger
}

/**
 * app logger实例
 */
export const logger = createLoggerInstance('Api', { filename: 'api.log' })

export const taskLogger = createLoggerInstance('AsyncTask', { filename: 'task.log' })

