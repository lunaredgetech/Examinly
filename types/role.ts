// Role enum to avoid Prisma client dependency in middleware
export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  INSTITUTION_ADMIN = "INSTITUTION_ADMIN",
  EXAMINER = "EXAMINER",
  PARENT = "PARENT",
  STUDENT = "STUDENT"
}