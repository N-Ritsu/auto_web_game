// 雪解けの谷（天気の版）。決まりの元は prototypes/play-weather/sim.js（監修）。sim.js はその写し（npm run copy で写す）
import * as S from './sim.js'; import { start } from '../../art/terra/weather.js';
await start({ S, seed: 3 });
