import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { useState, useMemo } from 'react'
import ExerciseList from './components/ExerciseList'
import WorkoutLogger from './components/WorkoutLogger'
import Auth from './components/Auth'
import api from './services/api'
import type { WorkoutStats, MuscleLoadDto, MuscleTimeSeriesDto } from './types'
import './App.css'
import { Dumbbell, ClipboardList, BarChart3, LogOut, TrendingUp } from 'lucide-react'

const queryClient = new QueryClient()

/**
 * Renders a stacked area chart showing muscle volume over time.
 * Data stretches to fill the chart width (index-based spanning).
 */
function StackedAreaChart({ data, timeframe }: { data: MuscleTimeSeriesDto[], timeframe: 'week' | 'month' | 'year' }) {
  const width = 400
  const height = 180
  const padding = 25
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2

  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-gray-600 text-[10px] font-black uppercase border border-dashed border-gray-800 rounded-2xl">
        No training data for this period
      </div>
    )
  }

  const muscles = data[0].distribution.map(d => d.muscleGroup)
  const colors = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#f43f5e', '#eab308']

  const maxPointVolume = Math.max(...data.map(d => 
    d.distribution.reduce((sum, m) => sum + m.volume, 0)
  ), 1000)

  const paths = muscles.map((muscle, mIdx) => {
    const points = data.map((d, i) => {
      // Index-based spanning: stretch data to fill width
      const x = data.length > 1 
        ? padding + (i / (data.length - 1)) * chartWidth
        : padding + chartWidth / 2
        
      const bottomVolume = d.distribution.slice(0, mIdx).reduce((sum, m) => sum + m.volume, 0)
      const topVolume = bottomVolume + d.distribution[mIdx].volume
      const y = padding + chartHeight - (topVolume / maxPointVolume) * chartHeight
      const bottomY = padding + chartHeight - (bottomVolume / maxPointVolume) * chartHeight
      return { x, y, bottomY }
    })

    if (points.length === 0) return { muscle, path: '', color: colors[mIdx % colors.length] }

    const areaPath = data.length > 1 
      ? [
          `M ${points[0].x},${points[0].bottomY}`,
          ...points.map(p => `L ${p.x},${p.y}`),
          ...[...points].reverse().map(p => `L ${p.x},${p.bottomY}`),
          'Z'
        ].join(' ')
      : [
          `M ${points[0].x - 10},${points[0].bottomY}`,
          `L ${points[0].x - 10},${points[0].y}`,
          `L ${points[0].x + 10},${points[0].y}`,
          `L ${points[0].x + 10},${points[0].bottomY}`,
          'Z'
        ].join(' ')

    return { muscle, path: areaPath, color: colors[mIdx % colors.length] }
  })

  // Labels reflect the actual range of the DATA
  const renderLabels = () => {
    const startLabel = timeframe === 'year' 
      ? new Date(data[0].date).toLocaleDateString(undefined, { month: 'short' })
      : new Date(data[0].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      
    const endLabel = timeframe === 'year'
      ? new Date(data[data.length - 1].date).toLocaleDateString(undefined, { month: 'short' })
      : new Date(data[data.length - 1].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

    if (data.length === 1) {
      return (
        <text x={padding + chartWidth / 2} y={height - 5} fill="#4b5563" fontSize="8" fontWeight="bold" textAnchor="middle">
          {startLabel}
        </text>
      )
    }

    return (
      <>
        <text x={padding} y={height - 5} fill="#4b5563" fontSize="8" fontWeight="bold">
          {startLabel}
        </text>
        <text x={width - padding} y={height - 5} fill="#4b5563" fontSize="8" fontWeight="bold" textAnchor="end">
          {endLabel}
        </text>
      </>
    )
  }

  return (
    <div className="w-full">
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {[0, 0.5, 1].map((v, i) => (
          <line key={i} x1={padding} y1={padding + chartHeight - v * chartHeight} x2={width - padding} y2={padding + chartHeight - v * chartHeight} stroke="#1f2937" strokeWidth="1" strokeDasharray="4 4" />
        ))}
        {paths.map((p, i) => (
          <path key={i} d={p.path} fill={p.color} fillOpacity="0.25" stroke={p.color} strokeWidth="1.5" strokeLinejoin="round" />
        ))}
        {renderLabels()}
      </svg>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-2 justify-center">
        {paths.map((p, i) => (
          <div key={i} className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="text-[7px] font-black uppercase text-gray-500">{p.muscle}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Renders a radar chart showing set distribution across muscle groups.
 * Includes a distinct "web" background design with multiple concentric levels.
 */
function RadarChart({ data }: { data: MuscleLoadDto[] }) {
  if (!data || data.length === 0) return null

  const size = 220
  const center = size / 2
  const radius = size * 0.35
  const levels = 4 // Increased levels for a denser "net" look
  
  const angleStep = (Math.PI * 2) / data.length
  const maxSets = Math.max(...data.map(d => d.sets), 5)

  const polyPoints = data.map((d, i) => {
    const r = (d.sets / maxSets) * radius
    const x = center + r * Math.cos(i * angleStep - Math.PI / 2)
    const y = center + r * Math.sin(i * angleStep - Math.PI / 2)
    return `${x},${y}`
  }).join(' ')

  return (
    <div className="flex flex-col items-center py-4">
      <svg width={size} height={size} className="overflow-visible">
        {/* Concentric Net Rings */}
        {[...Array(levels)].map((_, l) => {
          const r = ((l + 1) / levels) * radius
          const gridPoints = data.map((_, i) => {
            const x = center + r * Math.cos(i * angleStep - Math.PI / 2)
            const y = center + r * Math.sin(i * angleStep - Math.PI / 2)
            return `${x},${y}`
          }).join(' ')
          return (
            <polygon 
              key={l} 
              points={gridPoints} 
              fill="none" 
              stroke="#374151" 
              strokeWidth="1" 
              strokeOpacity={0.5}
            />
          )
        })}
        
        {/* Radial Axis Lines */}
        {data.map((d, i) => {
          const x = center + radius * Math.cos(i * angleStep - Math.PI / 2)
          const y = center + radius * Math.sin(i * angleStep - Math.PI / 2)
          return (
            <g key={i}>
              <line 
                x1={center} 
                y1={center} 
                x2={x} 
                y2={y} 
                stroke="#374151" 
                strokeWidth="1" 
                strokeOpacity={0.5}
              />
              <text 
                x={center + (radius + 15) * Math.cos(i * angleStep - Math.PI / 2)} 
                y={center + (radius + 10) * Math.sin(i * angleStep - Math.PI / 2)} 
                fill="#9ca3af" 
                fontSize="7" 
                fontWeight="900" 
                textAnchor="middle" 
                className="uppercase tracking-widest"
              >
                {d.muscleGroup}
              </text>
            </g>
          )
        })}

        {/* Data Shape */}
        <polygon 
          points={polyPoints} 
          fill="rgba(249, 115, 22, 0.25)" 
          stroke="#f97316" 
          strokeWidth="2.5" 
          strokeLinejoin="round" 
        />
      </svg>
    </div>
  )
}

/**
 * Main analytics dashboard view.
 */
function AnalyticsDashboard() {
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'year'>('week')

  const { data: stats } = useQuery<WorkoutStats[]>({
    queryKey: ['workout-stats'],
    queryFn: async () => {
      const { data } = await api.get('/workouts/stats')
      return data
    }
  })

  const { data: timeSeries } = useQuery<MuscleTimeSeriesDto[]>({
    queryKey: ['muscle-timeseries', timeframe],
    queryFn: async () => {
      const { data } = await api.get(`/workouts/analytics/muscle-timeseries?timeframe=${timeframe}`)
      return data
    }
  })

  const aggregatedDist = useMemo(() => {
    if (!timeSeries || timeSeries.length === 0) return []
    const muscleMap: Record<string, { volume: number, sets: number }> = {}
    timeSeries.forEach(point => {
      point.distribution.forEach(d => {
        if (!muscleMap[d.muscleGroup]) muscleMap[d.muscleGroup] = { volume: 0, sets: 0 }
        muscleMap[d.muscleGroup].volume += d.volume
        muscleMap[d.muscleGroup].sets += d.sets
      })
    })
    return Object.entries(muscleMap).map(([muscleGroup, data]) => ({ muscleGroup, ...data }))
  }, [timeSeries])

  const totalVolume = stats?.reduce((acc, curr) => acc + curr.totalTonnage, 0) || 0
  const workoutCount = stats?.length || 0

  return (
    <div className="space-y-6 pb-10">
      <h2 className="text-2xl font-black tracking-tight uppercase flex items-center gap-2">Performance <TrendingUp className="text-orange-500" size={20} /></h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 p-4 rounded-2xl border border-gray-700">
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">Total Volume</p>
          <p className="text-2xl font-black text-orange-500">{totalVolume.toLocaleString()}<span className="text-sm ml-1 text-gray-500">kg</span></p>
        </div>
        <div className="bg-gray-800 p-4 rounded-2xl border border-gray-700">
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-1">Workouts</p>
          <p className="text-2xl font-black text-orange-500">{workoutCount}</p>
        </div>
      </div>
      <div className="flex bg-gray-800 p-1 rounded-xl border border-gray-700 w-fit">
        {(['week', 'month', 'year'] as const).map((t) => (
          <button key={t} onClick={() => setTimeframe(t)} className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${timeframe === t ? 'bg-orange-500 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}>{t}</button>
        ))}
      </div>
      <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
        <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-6">Training Focus Evolution</p>
        <StackedAreaChart data={timeSeries || []} timeframe={timeframe} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-8">Set Distribution</p>
          {aggregatedDist.length > 0 ? <RadarChart data={aggregatedDist} /> : <div className="h-[200px] flex items-center justify-center text-gray-600 text-[10px] font-black uppercase">No Data</div>}
        </div>
        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mb-6">Volume Load (kg)</p>
          <div className="space-y-4">
            {aggregatedDist.length > 0 ? [...aggregatedDist].sort((a,b) => b.volume - a.volume).slice(0, 5).map((d, i) => {
              const maxVol = Math.max(...aggregatedDist.map(x => x.volume))
              return (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-black uppercase tracking-wide">{d.muscleGroup}</span>
                    <span className="text-[10px] font-bold text-orange-500">{d.volume.toLocaleString()}</span>
                  </div>
                  <div className="h-2 bg-gray-900 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full" style={{ width: `${(d.volume / maxVol) * 100}%` }} />
                  </div>
                </div>
              )
            }) : <p className="text-center text-gray-600 text-[10px] font-bold uppercase py-4">No data</p>}
          </div>
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">Recent Sessions</p>
        {stats && stats.length > 0 ? stats.slice().reverse().map((s, i) => (
          <div key={i} className="bg-gray-800/50 p-4 rounded-xl flex justify-between items-center border border-gray-700/30">
            <div><p className="font-bold text-sm">Workout</p><p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">{new Date(s.date).toLocaleDateString()}</p></div>
            <p className="font-black text-orange-500/80">{s.totalTonnage.toLocaleString()}kg</p>
          </div>
        )) : <p className="text-center text-gray-600 text-xs font-bold uppercase py-4">No recent activity</p>}
      </div>
    </div>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState<'workouts' | 'exercises' | 'analytics'>('workouts')
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))

  const handleLogin = (newToken: string) => {
    localStorage.setItem('token', newToken)
    setToken(newToken)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  if (!token) return <QueryClientProvider client={queryClient}><Auth onLogin={handleLogin} /></QueryClientProvider>

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gray-900 text-white pb-24">
        <header className="p-6 pb-2 flex justify-between items-start">
          <div><h1 className="text-4xl font-black text-orange-500 tracking-tighter">SKWAT</h1><p className="text-gray-500 font-medium text-sm uppercase tracking-widest">Level Up</p></div>
          <button onClick={handleLogout} className="p-3 bg-gray-800 rounded-xl text-gray-500 hover:text-red-400 transition-colors"><LogOut size={20} /></button>
        </header>
        <main className="p-4 max-w-lg mx-auto">
          {activeTab === 'workouts' && <WorkoutLogger />}
          {activeTab === 'exercises' && <ExerciseList />}
          {activeTab === 'analytics' && <AnalyticsDashboard />}
        </main>
        <nav className="fixed bottom-0 left-0 right-0 bg-gray-800/90 backdrop-blur-lg border-t border-gray-700 px-6 py-3 flex justify-between items-center z-50">
          <button onClick={() => setActiveTab('workouts')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'workouts' ? 'text-orange-500' : 'text-gray-400'}`}><ClipboardList size={24} /><span className="text-[10px] font-bold uppercase tracking-widest">Workout</span></button>
          <button onClick={() => setActiveTab('exercises')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'exercises' ? 'text-orange-500' : 'text-gray-400'}`}><Dumbbell size={24} /><span className="text-[10px] font-bold uppercase tracking-widest">Library</span></button>
          <button onClick={() => setActiveTab('analytics')} className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'analytics' ? 'text-orange-500' : 'text-gray-400'}`}><BarChart3 size={24} /><span className="text-[10px] font-bold uppercase tracking-widest">Stats</span></button>
        </nav>
      </div>
    </QueryClientProvider>
  )
}

export default App
