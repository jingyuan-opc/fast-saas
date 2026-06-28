import {
    ImageGenerationRequest,
    ImageGenerationResponse,
    ImageItem
} from '~~/server/types/llm'
import { IImageGenerationModel } from './image-generation.interface'
import { logger } from '~~/server/utils/logger'

export class EvoLinkClient implements IImageGenerationModel {
    private apiKey: string;
    private baseURL: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
        this.baseURL = 'https://api.evolink.ai';
    }

    private async createImage(model: string, prompt: string, options = {}) {
        const response = await fetch(`${this.baseURL}/v1/images/generations`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ model, prompt, ...options })
        });

        return response.json();
    }

    async getTask(taskId: string) {
        const response = await fetch(`${this.baseURL}/v1/tasks/${taskId}`, {
            headers: { 'Authorization': `Bearer ${this.apiKey}` }
        });

        return response.json();
    }

    async waitForCompletion(taskId: string, timeout = 180000) {
        const startTime = Date.now();

        while (Date.now() - startTime < timeout) {
            const task = await this.getTask(taskId);
            logger.info('EvoLink任务状态:', task);

            if (task.status === 'completed') {
                return task.result;
            } else if (task.status === 'failed') {
                throw new Error(`任务失败: ${task.error}`);
            }

            await new Promise(resolve => setTimeout(resolve, 5000));
        }

        throw new Error('任务执行超时');
    }


    // 使用示例
    async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {

        // 创建任务
        const task = await this.createImage(
            request.config.model || 'z-image-turbo',
            request.prompt

        )
        logger.info('EvoLink任务已创建:', task);
        if (!task || !task.id) {
            throw new Error('EvoLink任务创建失败')
        }
        try {
            // 等待完成
            const result = await this.waitForCompletion(task.id);
            logger.info('EvoLink图像生成完成:', result.results);

            // 构建响应对象
            const imageItems = result.results.map((url: string) => {
                return new ImageItem(
                    url,
                    request.config.size || '1024x1024'
                )
            })

            return new ImageGenerationResponse(imageItems)
        } catch (error: any) {
            logger.error('EvoLink图像生成失败:', error)
            throw new Error(`EvoLink图像生成失败: ${error.message}`)
        }
    }

}