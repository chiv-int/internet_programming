import { IsIn, IsOptional, IsString } from 'class-validator';
import { CATEGORIES, type Category } from '../event.entity.js';


export class ListEventsQuery {
  @IsOptional()
  @IsIn(CATEGORIES)
  category?: Category;

  @IsOptional()
  @IsString()
  search?: string;
}
