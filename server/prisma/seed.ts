import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // User Roles
  const roles = await Promise.all([
    prisma.userRole.upsert({
      where: { name: 'viewer' },
      update: {},
      create: { name: 'viewer' }
    }),
    prisma.userRole.upsert({
      where: { name: 'admin' },
      update: {},
      create: { name: 'admin' }
    }),
    prisma.userRole.upsert({
      where: { name: 'super_admin' },
      update: {},
      create: { name: 'super_admin' }
    })
  ])

  // User Statuses
  const statuses = await Promise.all([
    prisma.userStatus.upsert({
      where: { name: 'active' },
      update: {},
      create: { name: 'active' }
    }),
    prisma.userStatus.upsert({
      where: { name: 'locked' },
      update: {},
      create: { name: 'locked' }
    }),
    prisma.userStatus.upsert({
      where: { name: 'pending_verification' },
      update: {},
      create: { name: 'pending_verification' }
    })
  ])

  // Content Types
  const contentTypes = await Promise.all([
    prisma.contentType.upsert({
      where: { name: 'movie' },
      update: {},
      create: { name: 'movie' }
    }),
    prisma.contentType.upsert({
      where: { name: 'series' },
      update: {},
      create: { name: 'series' }
    })
  ])

  // Age Ratings
  const ageRatings = await Promise.all([
    prisma.ageRating.upsert({
      where: { name: 'G' },
      update: {},
      create: { name: 'G', description: 'General Audiences' }
    }),
    prisma.ageRating.upsert({
      where: { name: 'PG' },
      update: {},
      create: { name: 'PG', description: 'Parental Guidance Suggested' }
    }),
    prisma.ageRating.upsert({
      where: { name: 'PG-13' },
      update: {},
      create: { name: 'PG-13', description: 'Parents Strongly Cautioned' }
    }),
    prisma.ageRating.upsert({
      where: { name: 'R' },
      update: {},
      create: { name: 'R', description: 'Restricted' }
    }),
    prisma.ageRating.upsert({
      where: { name: 'NC-17' },
      update: {},
      create: { name: 'NC-17', description: 'Adults Only' }
    })
  ])

  // Subscription Statuses
  const subscriptionStatuses = await Promise.all([
    prisma.subscriptionStatus.upsert({
      where: { name: 'active' },
      update: {},
      create: { name: 'active' }
    }),
    prisma.subscriptionStatus.upsert({
      where: { name: 'canceled' },
      update: {},
      create: { name: 'canceled' }
    }),
    prisma.subscriptionStatus.upsert({
      where: { name: 'past_due' },
      update: {},
      create: { name: 'past_due' }
    }),
    prisma.subscriptionStatus.upsert({
      where: { name: 'pending' },
      update: {},
      create: { name: 'pending' }
    })
  ])

  // Billing Cycles
  const billingCycles = await Promise.all([
    prisma.billingCycle.upsert({
      where: { name: 'monthly' },
      update: {},
      create: { name: 'monthly' }
    }),
    prisma.billingCycle.upsert({
      where: { name: 'yearly' },
      update: {},
      create: { name: 'yearly' }
    })
  ])

  // Invoice Statuses
  const invoiceStatuses = await Promise.all([
    prisma.invoiceStatus.upsert({
      where: { name: 'paid' },
      update: {},
      create: { name: 'paid' }
    }),
    prisma.invoiceStatus.upsert({
      where: { name: 'due' },
      update: {},
      create: { name: 'due' }
    }),
    prisma.invoiceStatus.upsert({
      where: { name: 'failed' },
      update: {},
      create: { name: 'failed' }
    }),
    prisma.invoiceStatus.upsert({
      where: { name: 'void' },
      update: {},
      create: { name: 'void' }
    })
  ])

  // Ingest Job Statuses
  const ingestJobStatuses = await Promise.all([
    prisma.ingestJobStatus.upsert({
      where: { name: 'pending' },
      update: {},
      create: { name: 'pending' }
    }),
    prisma.ingestJobStatus.upsert({
      where: { name: 'processing' },
      update: {},
      create: { name: 'processing' }
    }),
    prisma.ingestJobStatus.upsert({
      where: { name: 'completed' },
      update: {},
      create: { name: 'completed' }
    }),
    prisma.ingestJobStatus.upsert({
      where: { name: 'failed' },
      update: {},
      create: { name: 'failed' }
    })
  ])

  // Comment Statuses
  const commentStatuses = await Promise.all([
    prisma.commentStatus.upsert({
      where: { name: 'visible' },
      update: {},
      create: { name: 'visible' }
    }),
    prisma.commentStatus.upsert({
      where: { name: 'hidden_by_moderator' },
      update: {},
      create: { name: 'hidden_by_moderator' }
    }),
    prisma.commentStatus.upsert({
      where: { name: 'reported' },
      update: {},
      create: { name: 'reported' }
    })
  ])

  // Notification Types
  const notificationTypes = await Promise.all([
    prisma.notificationType.upsert({
      where: { name: 'new_episode' },
      update: {},
      create: { name: 'new_episode' }
    }),
    prisma.notificationType.upsert({
      where: { name: 'promotion' },
      update: {},
      create: { name: 'promotion' }
    }),
    prisma.notificationType.upsert({
      where: { name: 'system' },
      update: {},
      create: { name: 'system' }
    })
  ])

  // Genres
  const genres = await Promise.all([
    prisma.genre.upsert({
      where: { name: 'Hành động' },
      update: {},
      create: { name: 'Hành động' }
    }),
    prisma.genre.upsert({
      where: { name: 'Tình cảm' },
      update: {},
      create: { name: 'Tình cảm' }
    }),
    prisma.genre.upsert({
      where: { name: 'Hài kịch' },
      update: {},
      create: { name: 'Hài kịch' }
    }),
    prisma.genre.upsert({
      where: { name: 'Kinh dị' },
      update: {},
      create: { name: 'Kinh dị' }
    }),
    prisma.genre.upsert({
      where: { name: 'Khoa học viễn tưởng' },
      update: {},
      create: { name: 'Khoa học viễn tưởng' }
    })
  ])

  // Sample Plans
  const monthlyPlanExists = await prisma.plan.findFirst({ where: { name: 'Basic Monthly' } });
  if (!monthlyPlanExists) {
    await prisma.plan.create({
      data: {
        name: 'Basic Monthly',
        description: 'Basic streaming plan with monthly billing',
        price: 199000,
        currency: 'VND',
        billingCycleId: billingCycles[0].id,
        isActive: true
      }
    });
  }

  const yearlyPlanExists = await prisma.plan.findFirst({ where: { name: 'Premium Yearly' } });
  if (!yearlyPlanExists) {
    await prisma.plan.create({
      data: {
        name: 'Premium Yearly',
        description: 'Premium streaming plan with yearly billing',
        price: 1990000,
        currency: 'VND',
        billingCycleId: billingCycles[1].id,
        isActive: true
      }
    });
  }

  console.log('✅ Database seeded successfully!')
  console.log(`Created ${roles.length} user roles`)
  console.log(`Created ${statuses.length} user statuses`)
  console.log(`Created ${contentTypes.length} content types`)
  console.log(`Created ${ageRatings.length} age ratings`)
  console.log(`Created ${genres.length} genres`)
  console.log(`Created 2 plans`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
