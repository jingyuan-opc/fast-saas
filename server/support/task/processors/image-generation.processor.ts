/**
 * 图片生成任务处理器
 * 集成火山引擎豆包Seedream图片生成API进行真实的图片生成
 */

import { TaskResult, LLMTaskInputData, TaskJobData } from '~~/server/types/task'
import { BaseTaskProcessor } from '~~/server/support/task/processors/base.processor'
import { ImageGenerationRequest, ImageGenerationResponse, ImageItem } from '~~/server/types/llm'
import { getImageGenerationModel } from '~~/server/support/ai/models'
import { imageProcessingService, ProcessedImageResult } from '@@/server/utils/image-processing'
import { taskLogger as logger } from '@@/server/utils/logger'
import { ValidateError, TaskCannotRetryableError } from '~~/server/utils/error'

const { appIdentity } = useRuntimeConfig().public

export class ImageGenerationProcessor extends BaseTaskProcessor {
  // 实现抽象方法：处理新任务
  async processNew(job: TaskJobData): Promise<TaskResult> {


    const taskId = job.taskId

    // 构建图片生成请求
    const imageInput = job.inputData

    // 报告进度开始
    await this.onProgress?.(taskId, 10)

    // 调用AI服务
    const result = await this.callAI(imageInput)

    await this.saveOutputData(taskId, result)

    return this.processWithExistingOutput(job, result)
  }

  // 实现抽象方法：基于现有LLM输出进行业务处理
  async processWithExistingOutput(job: TaskJobData, existingOutput: any): Promise<TaskResult> {
    const taskId = job.taskId

    logger.info(`Processing existing LLM output for image generation task: ${taskId}`)
    let existingOutputData = existingOutput as ImageGenerationResponse

    // 报告进度开始图片处理
    await this.onProgress?.(taskId, 50)
    let processedImages: ProcessedImageResult[]
    if (process.env.NODE_ENV === 'production') {
      // 处理图片：下载、生成缩略图、上传到云存储
      processedImages = await this.processGeneratedImages(existingOutputData.data, taskId, job.inputData)
      if (!processedImages || processedImages.length === 0) {
        throw new Error('图片处理失败')
      }
    } else {
      // 非生产环境使用原始图片URL
      processedImages = existingOutputData.data.map((image: ImageItem) => ({
        original: { url: image.url, key: 'demo1.png' },
        thumbnail: { url: image.url, key: 'demo2.jpeg' }
      }))
    }
    // 报告进度
    await this.onProgress?.(taskId, 90)
    return this.createSuccessResult(processedImages)

  }

  // 调用真实的AI服务
  private async callAI(input: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    const startTime = Date.now()

    let provider = input.config.provider
    if (!provider) {
      provider = 'volcengine'
    }

    // 使用 prompt 字段作为图片生成的提示词
    const prompt = input.prompt

    const model = input.config.model

    const imageGenerationModel = getImageGenerationModel(provider)
    if (!imageGenerationModel) {

      throw new TaskCannotRetryableError(`不支持的图片生成模型提供商: ${provider}`)
    }
    // throw new Error('手动异常')
    try {
      logger.info(`准备调用AI服务进行图片生成`, {
        provider: input.config.provider,
        prompt: prompt.substring(0, 100),
        model: model,
      })

      let result: ImageGenerationResponse
      // result = await imageGenerationModel.generateImage(input)
      // 这里调用图片生成API 
      if (process.env.NODE_ENV === 'production' &&  process.env.DEMO != 'true') {
        result = await imageGenerationModel.generateImage(input)
      } else {
        //测试环境不调用大模型
        result = new ImageGenerationResponse(
          [
            {
              url: 'http://cos.ai-photos.art/fast-saas/test/demo1.png'
            },
            {
              url: "http://cos.ai-photos.art/fast-saas/test/demo2.jpeg"
            }
          ]
        )
      }

      const processingTime = Date.now() - startTime

      logger.info(`AI图片生成完成`, {
        model: model,
        processingTime: `${processingTime}ms`,
        imageCount: result.data.length,
      })

      return result

    } catch (error: any) {
      logger.error('AI服务调用失败:', error)
      throw new Error(`AI图片生成失败: ${error.message}`)
    }
  }

  /**
 * 处理生成的图片：下载、生成缩略图、上传到云存储
 */
  private async processGeneratedImages(
    generatedImages: Array<ImageItem>,
    taskId: number,
    jobInputData: LLMTaskInputData
  ): Promise<Array<ProcessedImageResult>> {

    await this.onProgress?.(taskId, 60)

    const imageUrls = generatedImages.map(img => img.url)
    const processedResults = await imageProcessingService.processImages(imageUrls, {
      generateThumbnail: true,
      thumbnailWidth: 350,
      thumbnailHeight: 400,
      thumbnailQuality: 85,
      storagePrefix: `${appIdentity}/${jobInputData.fileStoreFolder || 'template-creation'}/results/`,
      filenameFormat: 'timestamp'
    })

    await this.onProgress?.(taskId, 80)


    logger.info('Image generate completed', processedResults)

    return processedResults
  }


}
