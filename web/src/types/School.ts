import { User } from './User';
import { Team } from './Team';

export interface School {

    id: number;
    source_id?: string;
    name: string;
    street: string;
    city: string;
    state: string; // 2-letter state code
    zip: string;
    country?: string; // default to 'USA'
    latitude?: number;
    longitude?: number;
    is_test?: boolean;

    users?: User[];
    teams?: Team[];

    level?: string; // e.g., 'High School', 'College'
}