/**
 * 文本生成任务处理器
 * 集成 AI 聊天服务进行真实的文本生成
 */

import { TaskResult, LLMTaskInputData, TaskJobData } from '~~/server/types/task'
import { BaseTaskProcessor } from '~~/server/support/task/processors/base.processor'
import { TextGenerationRequest, TextGenerationResponse } from '~~/server/types/llm'
import { HumanMessage } from '@langchain/core/messages'
import { createChatModelFromProvider } from '~~/server/services/chat/chat-model.factory'
import { ValidateError, TaskCannotRetryableError } from '~~/server/utils/error'
import { AiProviderType } from '~~/shared/types/ai-provider'
import { taskLogger as logger } from '@@/server/utils/logger'


export class TextGenerationProcessor extends BaseTaskProcessor {
  // 调用真实的AI服务
  private async callAI(input: TextGenerationRequest): Promise<TextGenerationResponse> {
    const startTime = Date.now()

    try {
      // 使用 message 字段，如果没有则使用 prompt 字段（兼容性）
      const message = input.prompt
      if (!message) {
        throw new Error('消息内容不能为空')
      }
      let provider = input.config.provider     
      let model = input.config.model
      logger.info(`调用AI服务进行文本生成`, {
        message: message.substring(0, 100),
        provider:provider,
        model: model,
      })
      const metadata = input.metadata || {}
      
      // 创建 ChatModel
      const chatModel = await createChatModelFromProvider(provider as AiProviderType, model)
     // 创建消息
     const humanMessage = new HumanMessage(message)
     
     // 发送请求
     const result = await chatModel.invoke([humanMessage])
     const content = result.content as string
     
     // 构建响应
     const response = new TextGenerationResponse(
       content,
       result.response_metadata
     )
     
      const processingTime = Date.now() - startTime

      logger.info(`AI文本生成完成`, {
        model: model,
        processingTime: `${processingTime}ms`,
        contentLength: result.content.length,
      })

      return result

    } catch (error: any) {
      logger.error('AI服务调用失败:', error)
      throw new Error(`AI文本生成失败: ${error.message}`)
    }
  }

  // 实现抽象方法：处理新任务
  async processNew(job: TaskJobData): Promise<TaskResult> {
    const taskId = job.taskId

    // 验证输入
    await this.validate(job.inputData)
    
    const textInput: TextGenerationRequest = {
      ...job.inputData
    }

    // 报告进度开始
    await this.onProgress?.(taskId, 10)

    // 调用AI服务
    const result = await this.withTimeout(
      this.callAI(textInput),
      180000, // 180秒超时（AI服务可能需要更长时间）
      new Error('AI文本生成超时')
    )
    //记录大模型输出，后续失败重试时不再需要重新调用
    super.saveOutputData(taskId, result)

    // 报告进度完成
    await this.onProgress?.(taskId, 90)

    // 处理业务逻辑t
    const businessResult = await this.processBusinessLogic(job.inputData, taskId, result)
    logger.info('businessResult', businessResult)
    // 返回结果
    return this.createSuccessResult(businessResult)

  }

  // 实现抽象方法：基于现有LLM输出进行业务处理
  async processWithExistingOutput(job: TaskJobData, existingOutput: any): Promise<TaskResult> {
    const taskId = job.taskId
    logger.info(`Processing existing LLM output for text generation task: ${taskId}`)
    // 直接进行业务处理
    const businessResult = await this.processBusinessLogic(job.inputData, taskId, existingOutput)
    return this.createSuccessResult(businessResult)
  }

  // 业务逻辑处理方法
  private async processBusinessLogic(input: LLMTaskInputData, taskId: number, llmOutput: any): Promise<any> {
    // 这里可以添加具体的业务逻辑处理
    // 例如：格式化输出、添加元数据、转换结

    return { content: llmOutput.content }
  }

  async validate(input: LLMTaskInputData): Promise<void> {
    // 检查是否包含 message 或 prompt 字段
    const hasPrompt = input.prompt && typeof input.prompt === 'string' && input.prompt.trim().length > 0

    if (!hasPrompt) {
      logger.error('Validation failed: message or prompt field is required and must be a non-empty string')
      throw new ValidateError('message or prompt field is required and must be a non-empty string')
    }



    // 检查消息长度
    const message = input.prompt
    if (message.length > 10000) {
      logger.error('Validation failed: message too long (max 10000 characters)')
      throw new ValidateError('message too long (max 10000 characters)')
    }

    // 检查temperature范围
    if (input.config.temperature !== undefined) {
      if (typeof input.config.temperature !== 'number' || input.config.temperature < 0 || input.config.temperature > 2) {
        logger.error('Validation failed: temperature must be between 0 and 2')
        throw new ValidateError('temperature must be between 0 and 2')
      }
    }

    // // 检查maxTokens范围
    // if (input.config.maxTokens !== undefined) {
    //   if (typeof input.maxTokens !== 'number' || input.maxTokens < 1 || input.maxTokens > 4096) {
    //     logger.error('Validation failed: maxTokens must be between 1 and 4096')
    //     return false
    //   }
    // }


  }


}