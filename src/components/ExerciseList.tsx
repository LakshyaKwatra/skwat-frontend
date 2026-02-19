import { useQuery } from '@tanstack/react-query'
import api from '../services/api'
import { Dumbbell, Search } from 'lucide-react'
import { useState } from 'react'
import type { ExerciseDto } from '../types'

const fetchExercises = async (): Promise<ExerciseDto[]> => {
  const { data } = await api.get('/exercises')
  return data
}

export default function ExerciseList() {
  const [searchTerm, setSearchTerm] = useState('')
  const { data: exercises, isLoading, error } = useQuery({
    queryKey: ['exercises'],
    queryFn: fetchExercises,
  })

  const filteredExercises = exercises?.filter(ex => 
    ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.primaryMuscle.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.secondaryMuscle?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (isLoading) return <div className="text-center p-10 font-bold uppercase tracking-widest text-gray-500 animate-pulse">Loading library...</div>
  if (error) return <div className="text-center p-10 text-red-500 font-bold uppercase tracking-widest">Error loading library</div>

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-black tracking-tight mb-6 uppercase">Exercise Library</h2>
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
        <input
          type="text"
          placeholder="SEARCH EXERCISES OR MUSCLES..."
          className="w-full bg-gray-800 border-none rounded-2xl py-4 pl-12 pr-4 text-white focus:ring-2 focus:ring-orange-500 outline-none font-bold placeholder-gray-600"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="space-y-3 pb-24">
        {filteredExercises?.map((exercise) => (
          <div 
            key={exercise.id} 
            className="bg-gray-800 p-4 rounded-2xl flex items-center gap-4 hover:bg-gray-750 transition-all cursor-pointer border border-transparent hover:border-gray-700 active:scale-95 group"
          >
            <div className="bg-gray-900 p-3 rounded-xl group-hover:bg-orange-500/10 transition-colors">
              <Dumbbell className="text-orange-500" size={24} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg tracking-tight group-hover:text-orange-500 transition-colors">{exercise.name}</h3>
              <div className="flex gap-2 mt-1">
                <span className="text-orange-500/80 text-[10px] font-black uppercase tracking-widest bg-orange-500/10 px-2 py-0.5 rounded">
                  {exercise.primaryMuscle}
                </span>
                {exercise.secondaryMuscle && (
                  <span className="text-gray-500 text-[10px] font-black uppercase tracking-widest bg-gray-700/50 px-2 py-0.5 rounded">
                    {exercise.secondaryMuscle}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {filteredExercises?.length === 0 && (
          <p className="text-center text-gray-500 mt-10 font-bold uppercase tracking-widest">No exercises found.</p>
        )}
      </div>
    </div>
  )
}
