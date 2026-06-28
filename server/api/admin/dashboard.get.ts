import { createSuccessResponse, createErrorResponse } from '@@/shared/types/api'
import { createFrom } from '~~/server/utils/object'
import { db } from '~~/server/database/client'
import { users, tasks, payments, subscriptions, creditAccounts } from '~~/server/database/schema/schema'
import { and, eq, sql } from 'drizzle-orm'
import { AdminDashboardData } from '@@/shared/types/admin'
import { logger } from '~~/server/utils/logger'


export default defineEventHandler(async (event) => {
  try {
    // Get user count
    const userCount = await db.select({
      count: sql<number>`count(*)`
    })
    .from(users)
    .where(eq(users.status, 'active'))

    const totalUsers = userCount[0]?.count || 0

    // Get environment variables (safe ones only)
    // let envs={...process.env}
    // for(let key in envs){
    //   if(key.startsWith('NUXT_')||key=='PATH'||key.startsWith('npm_')||key.startsWith('pnpm_')||key.startsWith('NODE_')){
    //     delete envs[key]
    //   }
    // }


    // Count different types of tasks total
    const [ paymentsn, subscriptionsn,tasksn] = await Promise.all([
      // Total payments
      db.select({
        count: sql<number>`count(*)`
      })
      .from(payments),

      // Total subscriptions
      db.select({
        count: sql<number>`count(*)`
      })
      .from(subscriptions),

      // Total tasks
       db.select({
        count: sql<number>`count(*)`
      })
      .from(tasks)
    ])

    const taskStats = {
     
      payments: paymentsn[0]?.count || 0,
      subscriptions: subscriptionsn[0]?.count || 0,
      totalTasks: tasksn[0]?.count || 0
    }




    const dashboardData = createFrom(AdminDashboardData, {
      users: {
        total: totalUsers
      },
      // environment: envs,
      stats: taskStats
    })


    return createSuccessResponse(dashboardData, 'Dashboard data retrieved successfully')

  } catch (error: any) {
    logger.error('Failed to retrieve admin dashboard data:', error)
    return createErrorResponse(500, 'Failed to retrieve dashboard data')
  }
})