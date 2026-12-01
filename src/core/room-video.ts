import { AppError } from '../domain';
import { youtube } from '../urls';
import { fail } from './game';

export function submittedVideo(url: string|undefined, official: boolean|undefined) {
  fail(official,'battle.officialRequired',400);
  try { return youtube(url ?? '').id; } catch { throw new AppError(400,'error.youtubeUrl'); }
}

export const watchURL=(id:string)=>'https://www.youtube.com/watch?v='+id;
