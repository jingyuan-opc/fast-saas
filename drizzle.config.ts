import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './server/database/schema',
  out: './drizzle',
  dialect: 'mysql',
  dbCredentials: {
    url: `mysql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
  },
  verbose: true,
  strict: true,
})
