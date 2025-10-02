'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { PlayerRole } from '@/lib/types'

interface RoleCardProps {
  role: PlayerRole
}

const roleInfo: Record<PlayerRole, { title: string; icon: string; description: string; color: string }> = {
  werewolf: {
    title: 'Werewolf',
    icon: '🐺',
    description: 'Kill one player each night. Win when werewolves equal or outnumber townsmen.',
    color: 'border-red-500'
  },
  doctor: {
    title: 'Doctor',
    icon: '⚕️',
    description: 'Save one player each night. Prevent werewolf kills and help the town survive.',
    color: 'border-green-500'
  },
  detective: {
    title: 'Detective',
    icon: '🔍',
    description: 'Investigate one player each night. Learn if they are Werewolf or Townsman.',
    color: 'border-blue-500'
  },
  townsman: {
    title: 'Townsman',
    icon: '👤',
    description: 'No special abilities. Use discussion and voting to eliminate werewolves.',
    color: 'border-gray-500'
  }
}

export function RoleCard({ role }: RoleCardProps) {
  const info = roleInfo[role]

  return (
    <Card className={`${info.color} border-2`}>
      <CardHeader className="text-center">
        <div className="text-6xl mb-2">{info.icon}</div>
        <CardTitle className="text-3xl">Your Role: {info.title}</CardTitle>
      </CardHeader>
      <CardContent className="text-center">
        <p className="text-muted-foreground">{info.description}</p>
      </CardContent>
    </Card>
  )
}
