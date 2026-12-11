










DELETE FROM "Booking";
DELETE FROM "Event";


CREATE TYPE "Role" AS ENUM ('STUDENT', 'ORGANISER');


ALTER TABLE "Booking" DROP COLUMN "email",
DROP COLUMN "name",
ADD COLUMN     "userId" INTEGER NOT NULL;


ALTER TABLE "Event" ADD COLUMN     "organiserId" INTEGER NOT NULL;


CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);


CREATE UNIQUE INDEX "User_email_key" ON "User"("email");


CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");


ALTER TABLE "Event" ADD CONSTRAINT "Event_organiserId_fkey" FOREIGN KEY ("organiserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "Booking" ADD CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
