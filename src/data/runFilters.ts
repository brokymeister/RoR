import { levels } from './ascensions.ts'

export const levelOptions = levels.map(n => ({ id: String(n), name: 'Ascension ' + n }))
export const modeOptions = [{ id: 'standard', name: 'Standard' }, { id: 'stripped', name: 'Stripped' }]
export const lengthOptions = [3, 4, 5].map(n => ({ id: String(n), name: n + ' games' }))
