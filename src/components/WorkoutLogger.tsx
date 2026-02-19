import { useState, useEffect } from 'react'
import { Plus, Check, Trash2, X, Search, Dumbbell, Timer } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import type { ExerciseDto, SetLog, WorkoutRequest } from '../types'

interface ActiveExercise {
  exercise: ExerciseDto
  sets: { weight: number, reps: number, setType: string }[]
}

export default function WorkoutLogger() {
  const queryClient = useQueryClient()
  const [activeExercises, setActiveExercises] = useState<ActiveExercise[]>([])
  const [isLogging, setIsLogging] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [startTime, setStartTime] = useState<string>('')
  const [seconds, setSeconds] = useState(0)

  // Timer logic
  useEffect(() => {
    let interval: number | undefined
    if (isLogging) {
      interval = window.setInterval(() => {
        setSeconds(s => s + 1)
      }, 1000)
    } else {
      setSeconds(0)
    }
    return () => clearInterval(interval)
  }, [isLogging])

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600)
    const mins = Math.floor((totalSeconds % 3600) / 60)
    const secs = totalSeconds % 60
    return `${hrs > 0 ? hrs + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const { data: exercises } = useQuery<ExerciseDto[]>({
    queryKey: ['exercises'],
    queryFn: async () => {
      const { data } = await api.get('/exercises')
      return data
    }
  })

  const saveWorkout = useMutation({
    mutationFn: async (workout: WorkoutRequest) => {
      const { data } = await api.post('/workouts', workout)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout-stats'] })
      setIsLogging(false)
      setActiveExercises([])
    }
  })

  const startWorkout = () => {
    setIsLogging(true)
    setStartTime(new Date().toISOString())
    setActiveExercises([])
  }

  const addExercise = (exercise: ExerciseDto) => {
    setActiveExercises([...activeExercises, {
      exercise,
      sets: [{ weight: 0, reps: 0, setType: 'NORMAL' }]
    }])
    setShowPicker(false)
    setSearchTerm('')
  }

  const removeExercise = (index: number) => {
    const newExs = [...activeExercises]
    newExs.splice(index, 1)
    setActiveExercises(newExs)
  }

  const addSet = (exerciseIndex: number) => {
    const newExercises = [...activeExercises]
    const lastSet = newExercises[exerciseIndex].sets[newExercises[exerciseIndex].sets.length - 1]
    newExercises[exerciseIndex].sets.push({
      weight: lastSet?.weight || 0,
      reps: lastSet?.reps || 0,
      setType: 'NORMAL'
    })
    setActiveExercises(newExercises)
  }

  const updateSet = (exerciseIndex: number, setIndex: number, field: 'weight' | 'reps', value: string) => {
    const newExs = [...activeExercises]
    const val = field === 'weight' ? parseFloat(value) : parseInt(value)
    // @ts-expect-error - dynamic field update where Typescript can't infer the specific key matches the value type
    newExs[exerciseIndex].sets[setIndex][field] = val || 0
    setActiveExercises(newExs)
  }

  const finishWorkout = () => {
    const workoutSets: SetLog[] = []
    let globalOrder = 0

    activeExercises.forEach((ae) => {
      ae.sets.forEach((s) => {
        workoutSets.push({
          exercise: { id: ae.exercise.id },
          weight: s.weight,
          reps: s.reps,
          setType: s.setType,
          orderIndex: globalOrder++
        })
      })
    })

    if (workoutSets.length === 0) return

    const workout: WorkoutRequest = {
      startTime,
      endTime: new Date().toISOString(),
      setLogs: workoutSets
    }
    saveWorkout.mutate(workout)
  }

  if (!isLogging) {
    return (
      <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-gray-700 rounded-3xl min-h-[400px]">
        <div className="bg-gray-800 p-6 rounded-full mb-6">
          <Plus size={48} className="text-gray-700" />
        </div>
        <p className="text-gray-500 mb-6 text-center max-w-xs font-bold uppercase tracking-widest text-xs">Ready to push your limits?</p>
        <button 
          onClick={startWorkout}
          className="bg-orange-500 hover:bg-orange-600 text-white font-black py-4 px-10 rounded-2xl transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-orange-500/20 uppercase tracking-widest"
        >
          Start Empty Workout
        </button>
      </div>
    )
  }

  return (
    <div className="pb-32">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-black tracking-tight uppercase">Active Session</h2>
          <div className="flex items-center gap-1.5 text-orange-500 font-black text-sm mt-0.5">
            <Timer size={14} strokeWidth={3} />
            <span className="tabular-nums tracking-wider">{formatTime(seconds)}</span>
          </div>
        </div>
        <button 
          onClick={() => setIsLogging(false)}
          className="text-red-500 font-black px-4 py-2 rounded-lg hover:bg-red-500/10 transition-colors uppercase text-xs tracking-widest"
        >
          Cancel
        </button>
      </div>

      <div className="space-y-6">
        {activeExercises.map((ex, exIdx) => (
          <div key={ex.exercise.id + exIdx} className="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700/50 shadow-xl">
            <div className="p-4 bg-gray-750 border-b border-gray-700 flex justify-between items-center">
              <h3 className="text-orange-500 font-black uppercase tracking-wide text-sm">{ex.exercise.name}</h3>
              <button 
                onClick={() => removeExercise(exIdx)}
                className="text-gray-500 hover:text-red-400 p-1"
              >
                <Trash2 size={18}/>
              </button>
            </div>
            
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-gray-500 text-[10px] font-black uppercase tracking-widest">
                    <th className="pb-3 pr-4">Set</th>
                    <th className="pb-3 pr-4 text-center">kg</th>
                    <th className="pb-3 pr-4 text-center">Reps</th>
                    <th className="pb-3 text-right">Done</th>
                  </tr>
                </thead>
                <tbody className="space-y-2">
                  {ex.sets.map((set, setIdx) => (
                    <tr key={setIdx}>
                      <td className="py-2 pr-4 font-black text-gray-500">{setIdx + 1}</td>
                      <td className="py-2 pr-2">
                        <input 
                          type="number" 
                          inputMode="decimal"
                          placeholder="0"
                          className="w-16 bg-gray-900 border-none rounded-lg py-2 text-center font-black focus:ring-2 focus:ring-orange-500 outline-none placeholder-gray-700 text-white"
                          value={set.weight || ''}
                          onChange={(e) => updateSet(exIdx, setIdx, 'weight', e.target.value)}
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input 
                          type="number" 
                          inputMode="numeric"
                          placeholder="0"
                          className="w-16 bg-gray-900 border-none rounded-lg py-2 text-center font-black focus:ring-2 focus:ring-orange-500 outline-none placeholder-gray-700 text-white"
                          value={set.reps || ''}
                          onChange={(e) => updateSet(exIdx, setIdx, 'reps', e.target.value)}
                        />
                      </td>
                      <td className="py-2 text-right">
                        <div className="w-8 h-8 rounded-lg bg-gray-700 flex items-center justify-center text-gray-500">
                          <Check size={18} strokeWidth={4}/>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button 
                onClick={() => addSet(exIdx)}
                className="w-full mt-4 py-3 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl text-[10px] font-black text-gray-400 hover:text-white transition-all uppercase tracking-widest border border-dashed border-gray-600"
              >
                + Add Set
              </button>
            </div>
          </div>
        ))}

        <button 
          className="w-full py-5 border-2 border-dashed border-orange-500/20 text-orange-500/60 hover:text-orange-500 hover:border-orange-500/50 hover:bg-orange-500/5 rounded-3xl font-black transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
          onClick={() => setShowPicker(true)}
        >
          <Plus size={20} />
          Add Exercise
        </button>
      </div>

      <div className="fixed bottom-24 left-4 right-4 z-40">
        <button 
          onClick={finishWorkout}
          disabled={activeExercises.length === 0 || saveWorkout.isPending}
          className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-700 disabled:text-gray-500 text-white font-black py-5 rounded-2xl shadow-2xl shadow-green-500/30 transition-all transform active:scale-95 uppercase tracking-widest"
        >
          {saveWorkout.isPending ? 'Saving...' : 'Finish Workout'}
        </button>
      </div>

      {/* Exercise Picker Modal */}
      {showPicker && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60] p-4 flex flex-col">
          <div className="bg-gray-900 w-full max-w-lg mx-auto rounded-3xl flex-1 flex flex-col overflow-hidden border border-gray-800 shadow-2xl">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h3 className="text-xl font-black tracking-tight uppercase">Select Exercise</h3>
              <button onClick={() => setShowPicker(false)} className="bg-gray-800 p-2 rounded-full text-gray-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input 
                  autoFocus
                  type="text" 
                  placeholder="SEARCH..." 
                  className="w-full bg-gray-800 rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-orange-500 font-bold text-white placeholder-gray-600"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {exercises?.filter(ex => 
                ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                ex.primaryMuscle.toLowerCase().includes(searchTerm.toLowerCase())
              ).map(ex => (
                <button 
                  key={ex.id}
                  onClick={() => addExercise(ex)}
                  className="w-full text-left bg-gray-800/50 hover:bg-orange-500/10 p-4 rounded-2xl flex items-center gap-4 transition-all border border-transparent hover:border-orange-500/30 group"
                >
                  <div className="bg-gray-900 p-3 rounded-xl group-hover:bg-orange-500/20 transition-colors">
                    <Dumbbell className="text-orange-500" size={20} />
                  </div>
                  <div>
                    <div className="font-bold text-gray-200 group-hover:text-white transition-colors">{ex.name}</div>
                    <div className="flex gap-2 mt-0.5">
                      <span className="text-[10px] text-orange-500 uppercase tracking-widest font-black">{ex.primaryMuscle}</span>
                      {ex.secondaryMuscle && (
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-black">/ {ex.secondaryMuscle}</span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
