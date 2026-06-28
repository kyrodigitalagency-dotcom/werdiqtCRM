const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find all mocked markets
  const mockedMarkets = await prisma.suggestedMarket.findMany({
    where: { reasoning: 'Auto-generated fallback market.' },
    select: { id: true, articleId: true }
  });

  const articleIds = mockedMarkets.map(m => m.articleId).filter(Boolean);

  console.log(`Found ${mockedMarkets.length} mocked markets for ${articleIds.length} articles.`);

  // Delete the mocked markets
  const deleted = await prisma.suggestedMarket.deleteMany({
    where: { reasoning: 'Auto-generated fallback market.' }
  });
  
  console.log(`Deleted ${deleted.count} mocked markets.`);

  // Reset the articles to unanalysed
  const updated = await prisma.rawArticle.updateMany({
    where: { id: { in: articleIds } },
    data: { analysed: false }
  });

  console.log(`Reset ${updated.count} articles to unanalysed.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
