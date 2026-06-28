/**
 * OpenAI模型独立实现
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

export class OpenAIModel implements IImageGenerationModel {
    

    /**
     * 生成图片
     */
    async generateImage(request : ImageGenerationRequest) : Promise<ImageGenerationResponse> {
        throw new Error('OpenAI图片生成暂不支持')
        //const model = createChatModelFromProvider('openai', request.config.model)
    }

}