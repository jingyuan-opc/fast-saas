/**
 * OpenRouter模型独立实现
 * 提供标准的文本生成接口
 */

import { ChatOpenAI } from '@langchain/openai'
import { HumanMessage } from '@langchain/core/messages'
import {
    TextGenerationRequest,
    TextGenerationResponse,
    TextGenerationConfig,
    ImageGenerationRequest,
    ImageGenerationResponse,
    ImageItem
} from '~~/server/types/llm'
import { IImageGenerationModel } from './image-generation.interface'
import { logger } from '~~/server/utils/logger'
import { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { AiProviderType } from '~~/shared/types/ai-provider'
import { createChatModelFromProvider } from '~~/server/services/chat/chat-model.factory'


export class OpenRouterModel implements IImageGenerationModel {
    private model : BaseChatModel | null = null

    /**
     * 初始化模型
     */
    private async initializeModel(modelName : string) {
        this.model = await createChatModelFromProvider('openrouter', modelName)
    }


    /**
     * 生成图片
     */
    async generateImage(request : ImageGenerationRequest) : Promise<ImageGenerationResponse> {
        try {
            await this.initializeModel(request.config.model!)
            let content = [
                {
                    type: 'text',
                    text: request.prompt,
                }];
            if (request.image) {
                if (typeof request.image === 'string') {
                    content.push({
                        type: 'image_url',
                        image_url: {
                            url: request.image
                        }
                    })
                } else if (Array.isArray(request.image)) {
                    content.push(...request.image.map((item) => ({
                        type: 'image_url',
                        image_url: {
                            url: item
                        }
                    })))
                }

            }

            // 创建消息
            const humanMessage = new HumanMessage(content)

            // 发送请求
            const result = await this.model!.invoke([humanMessage])
            const message = result.content
            console.log('openreouter response result:',message)
            logger.info('openrouter response:',message)

            if (message.images) {
                const images = message.images

                // images: [{ 'type': 'image_url', 'image_url': { 'url': '图片base64:类似  data:image/png;base64,xxx' } }]
                return new ImageGenerationResponse(
                    images.map((item : any) => ({ url: item['image_url']['url'] }))
                )
            }
            throw new Error('OpenRouter图像生成失败: 响应中没有图片')
        } catch (error : any) {
            logger.error('OpenRouter图像生成失败:', error)
            throw new Error(`OpenRouter图像生成失败: ${error.message}`)
        }
    }

}