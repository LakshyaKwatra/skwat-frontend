export interface UserDto {
  id: string
  username: string
  email: string
}

export interface ExerciseDto {
  id: string
  name: string
  primaryMuscle: string
  secondaryMuscle?: string
  custom: boolean
}

export interface SetLogDto {
  id: string
  exerciseId: string
  exerciseName: string
  weight: number
  reps: number
  setType: string
  orderIndex: number
}

export interface WorkoutDto {
  id: string
  startTime: string
  endTime: string
  notes?: string
  setLogs: SetLogDto[]
}

export interface MuscleLoadDto {
  muscleGroup: string
  volume: number
  sets: number
}

export interface MuscleTimeSeriesDto {
  date: string
  distribution: MuscleLoadDto[]
}

export type MuscleDistribution = MuscleLoadDto

export interface AuthResponse {
  token: string
  user: UserDto
}

export interface WorkoutStats {
  workoutId: string
  date: string
  totalTonnage: number
}

// Request Types
export interface SetLog {
  exercise: { id: string }
  weight: number
  reps: number
  setType: string
  orderIndex: number
}

export interface WorkoutRequest {
  startTime: string
  endTime: string
  notes?: string
  setLogs: SetLog[]
}
