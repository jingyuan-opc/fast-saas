/**
 * 统一的图像生成接口
 * 基于火山引擎VolcengineModel的generateImage方法签名定义
 */

import {
  ImageGenerationRequest,
  ImageGenerationResponse
} from '~~/server/types/llm'

/**
 * 图像生成模型接口
 * 所有图像生成模型都应实现此接口
 */
export interface IImageGenerationModel {
  /**
   * 生成图片
   * @param request 图像生成请求
   * @returns 图像生成响应
   */
  generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResponse>
}