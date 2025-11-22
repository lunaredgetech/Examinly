# Troubleshooting Transaction Errors

## Error: Transaction API error: Transaction not found (P2028)

This error occurs when a transaction times out or is closed before the client can finish its operations.

### Symptoms
- `PrismaClientKnownRequestError: Transaction API error: Transaction not found`
- Long running requests (e.g. > 15s)
- Occurs during complex updates involving `prisma.$transaction`

### Cause
The default transaction timeout in Prisma is 5 seconds (or 15s in some versions/configurations). If the database is slow or the operations inside the transaction take longer, the transaction is rolled back by the database/Prisma, but the client code continues execution until it tries to commit or use the transaction again, resulting in "Transaction not found".

### Solution
Increase the `timeout` and `maxWait` parameters in `prisma.$transaction`.

```typescript
await prisma.$transaction(async (tx) => {
  // ... operations
}, {
  maxWait: 20000, // Wait up to 20s for a connection
  timeout: 60000, // Allow transaction to run for 60s
})
```

### Performance Optimization
If `deleteMany` or `updateMany` operations are slow, ensure that the fields used in `where` clauses are indexed in `prisma/schema.prisma`.
For example, if deleting questions by `examId`, ensure `Question` model has `@@index([examId])`.
