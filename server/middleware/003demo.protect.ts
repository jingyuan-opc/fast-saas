
import { logger } from '@@/server/utils/logger'



/**
 * 服务器端JWT认证中间件
 * 应用于所有/server/api/开头的路由
 */
export default defineEventHandler(async (event) => {
    if (process.env.DEMO != 'true') {
        return
    }
    // 只对特定的路由应用认证中间件
    if (event.path?.startsWith('/api/user/password')  && event.method == 'POST') {

        return createErrorResponse(400, '当前是演示环境，为不影响大家使用演示账号，已关闭该功能')
    }
    if ((event.path?.startsWith('/api/admin/credit-packages/') || event.path?.startsWith('/api/admin/pricing-plans/')) && (event.method == 'POST' || event.method == 'DELETE'|| event.method == 'PUT')) {

        return createErrorResponse(400, '当前是演示环境，为不影响大家使用演示账号，已关闭该功能')
    }

})