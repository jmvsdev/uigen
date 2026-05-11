import 'server-only'
import { prisma } from './prisma'
import { getSession, type SessionPayload } from './auth'

// Models and their RLS WHERE filters for non-admin users
function modelFilters(userId: string): Record<string, object> {
  const sellerFilter = { OR: [{ sellerId: userId }, { sellerId: null }] }
  return {
    Contact:          sellerFilter,
    Deal:             sellerFilter,
    Activity:         sellerFilter,
    Contract:         { contact: sellerFilter },
    Project:          { OR: [{ userId }, { userId: null }] },
    SurveySubmission: { surveyorId: userId },
  }
}

// Operations that accept a `where` clause
const FILTERED_OPS = new Set([
  'findMany', 'findFirst', 'findFirstOrThrow',
  'count', 'aggregate', 'groupBy',
  'updateMany', 'deleteMany',
])

function buildScopedClient(userId: string) {
  const filters = modelFilters(userId)

  return prisma.$extends({
    name: 'rls',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }: {
          model: string
          operation: string
          args: Record<string, unknown>
          query: (args: unknown) => Promise<unknown>
        }) {
          const filter = filters[model]
          if (filter && FILTERED_OPS.has(operation)) {
            args.where = args.where ? { AND: [filter, args.where] } : filter
          }
          return query(args)
        },
      },
    },
  })
}

export async function getScopedPrisma(): Promise<{
  db: typeof prisma
  session: SessionPayload
}> {
  const session = await getSession()
  if (!session) throw new Error('Unauthorized')

  if (session.role === 'admin') {
    return { db: prisma, session }
  }

  // Cast to base PrismaClient type — the extended client is a superset, cast is safe
  return { db: buildScopedClient(session.userId) as unknown as typeof prisma, session }
}
