import { prisma } from './src/lib/prisma';
async function test() {
  try {
    console.log(await prisma.rawArticle.count());
  } catch(e) {
    console.log(e);
  }
}
test().finally(()=>process.exit(0));
