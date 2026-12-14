import type {LocationInput} from './validation'
import type {TemperatureDay} from './weather-types'
export interface Summary{id:string;input:LocationInput;name:string;latitude:number;longitude:number;timezone:string;startDate:string;endDate:string;retrievedAt:string;createdAt:string;updatedAt:string}
export type Snapshot=Summary & {daily:TemperatureDay[]}
