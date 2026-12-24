globalThis.__BILLMATE_SERVERLESS__ = true
const { default: app } = await import('../server/index.js')

export default app
