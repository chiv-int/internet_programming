import { IsInt, Max, Min } from 'class-validator';



export class CreateBookingDto {
  @IsInt()
  @Min(1)
  @Max(4)
  seats: number;
}
