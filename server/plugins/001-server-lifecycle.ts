import { logger } from '~~/server/utils/logger'
import { initializeTaskSystem } from '~~/server/support/task'
import { initializeStorageServices } from '~~/server/support/storage'

export default defineNitroPlugin(async (nitroApp) => {
    logger.warn(`【on server start】,node_env:${process.env.NODE_ENV}`)
    let envs={...process.env}
    envs.NUXT_VITE_NODE_OPTIONS=''
    envs.NODE_PATH=''
    envs.PATH=''

    logger.info('process.env:', envs)

    if (process.env.NODE_ENV === 'prerender') {
        return
    }
    try {
        // 初始化任务系统
        await initializeTaskSystem()

        logger.info('✅ Task system initialized successfully')

        // 初始化存储服务
        await initializeStorageServices()
        logger.info('✅ Storage services initialized successfully')

        // 注册关闭钩子
        nitroApp.hooks.hook('close', async () => {
            const { closeDb } = await import('~~/server/database/client')
            await closeDb()

            const { emailService } = await import('~~/server/support/email.service')
            await emailService.close()

            const { shutdownTaskSystem } = await import('~~/server/support/task')
            await shutdownTaskSystem()
            logger.warn('✅ Task system shutdown completed')
        })
    } catch (error) {
        console.error('❌ Failed to initialize task system:', error)
        // 这里可以选择是否要让应用启动失败
        process.exit(1)
    }
})