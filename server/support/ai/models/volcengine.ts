/**
 * 火山引擎豆包Seedream 4.0图片生成API客户端
 * 基于火山引擎API实现的图片生成工具
 * 支持文生图、图生图、多图融合、组图生成等功能
 */

import {
    ImageGenerationRequest,
    ImageGenerationResponse
} from '~~/server/types/llm'
import { IImageGenerationModel } from './image-generation.interface'
import { logger } from '~~/server/utils/logger'

export class VolcengineModel implements IImageGenerationModel {
    private apiKey : string |undefined
    private baseUrl : string|undefined
    private headers : Record<string, string> = {}

    private async init() {
        if (!this.apiKey) {
            const { adminAiProviderService } = await import('~~/server/services/admin/ai-provider.service')
            const provider = await adminAiProviderService.getProviderByType('volcengine')
            this.apiKey = provider!.apiKey
            this.baseUrl = provider!.baseUrl||'https://ark.cn-beijing.volces.com/api/v3'
            this.headers = {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            }
        }
    }

    /**
     * 发送HTTP请求
     */
    private async makeRequest(url : string, payload : any) : Promise<any> {
        await this.init()
        //logger.info('向火山引擎API发送请求', { prompt:payload.prompt })
        if (!this.apiKey) {
            throw new Error('火山引擎API密钥未配置')
        }
        const response = await fetch(url, {
            method: 'POST',
            headers: this.headers,
            body: JSON.stringify(payload)
        })

        if (!response.ok) {
            const errorText = await response.text()
            logger.error('火山引擎API调用失败', {
                status: response.status,
                errorText
            })
            throw new Error(`图片生成服务调用失败: ${response.status}`)
        }

        const data = await response.json()
        //logger.info('火山引擎API调用成功', { data })
        return data
    }

    /**
     * 构建请求载荷
     */
    private buildPayload(request : ImageGenerationRequest) : any {
        const payload : any = {
            model: request.config.model || 'doubao-seedream-4-5-251128',
            prompt: request.prompt,
            size: request.config.size || '2K',
            watermark: request.config.watermark || false
        }

        // 添加可选参数
        if (request.config.seed !== undefined && request.config.seed !== -1) {
            payload.seed = request.config.seed
        }

        if (request.image) {
            payload.image = request.image
        }

        if (request.config.max_images && request.config.max_images > 1) {
            payload.sequential_image_generation = 'auto'
            payload.sequential_image_generation_options = { sequential_image_generation_options: { max_images: request.config.max_images } }
        }
        return payload
    }

    /**
     * 生成图片
     */
    async generateImage(request : ImageGenerationRequest) : Promise<ImageGenerationResponse> {
        try {

            const url = `${this.baseUrl}/images/generations`
            const payload = this.buildPayload(request)

            const data = await this.makeRequest(url, payload)

            // 构建响应对象
            const response = new ImageGenerationResponse(

                data.data.map((item : any) => ({
                    url: item.url,
                    size: item.size
                }))
            )

            // logger.info('火山引擎图片生成完成', {
            //   model: request.config?.model,
            //   imageCount: response.data.length
            // })

            return response

        } catch (error : any) {
            logger.error('火山引擎图片生成失败:', error)
            throw new Error(`火山引擎图片生成失败: ${error.message}`)
        }
    }


}