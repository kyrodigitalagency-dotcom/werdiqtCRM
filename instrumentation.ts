export async function register() {
  // Only run on the server in Node.js runtime (not Edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startScheduler } = await import('./src/workers/scheduler')
    startScheduler()
  }
}
