import type { Player, NightAction } from './types'

// Check if townsmen win (all werewolves dead)
export function checkTownsmenWin(players: Player[]): boolean {
  const alivePlayers = players.filter(p => p.is_alive && !p.is_moderator)
  const aliveWerewolves = alivePlayers.filter(p => p.role === 'werewolf')
  return aliveWerewolves.length === 0 && alivePlayers.length > 0
}

// Check if werewolves win (werewolves >= townsmen)
export function checkWerewolvesWin(players: Player[]): boolean {
  const alivePlayers = players.filter(p => p.is_alive && !p.is_moderator)
  const aliveWerewolves = alivePlayers.filter(p => p.role === 'werewolf')
  const aliveTownsmen = alivePlayers.filter(p => p.role !== 'werewolf')

  return aliveWerewolves.length >= aliveTownsmen.length && aliveWerewolves.length > 0
}

// Resolve night actions
export function resolveNightActions(nightAction: NightAction): {
  killedPlayerId: string | null
  saved: boolean
  message: string
} {
  const { werewolf_targets, doctor_target } = nightAction

  // No werewolf target
  if (!werewolf_targets || werewolf_targets.length === 0) {
    return {
      killedPlayerId: null,
      saved: false,
      message: 'Nobody died last night'
    }
  }

  // Pick werewolf target
  let targetId: string
  if (werewolf_targets.length === 1) {
    targetId = werewolf_targets[0]
  } else {
    // Multiple werewolves - random pick if they chose different targets
    const uniqueTargets = [...new Set(werewolf_targets)]
    if (uniqueTargets.length === 1) {
      targetId = uniqueTargets[0]
    } else {
      targetId = uniqueTargets[Math.floor(Math.random() * uniqueTargets.length)]
    }
  }

  // Check if doctor saved the target
  if (doctor_target === targetId) {
    return {
      killedPlayerId: null,
      saved: true,
      message: 'Nobody died last night'
    }
  }

  return {
    killedPlayerId: targetId,
    saved: false,
    message: 'A player was killed last night'
  }
}

// Count votes and determine result
export function resolveVotes(votes: { voter_id: string; target_id: string | null }[]): {
  eliminatedPlayerId: string | null
  isTie: boolean
  voteCounts: Record<string, number>
} {
  const voteCounts: Record<string, number> = {}

  // Count votes
  for (const vote of votes) {
    const targetId = vote.target_id || 'skip'
    voteCounts[targetId] = (voteCounts[targetId] || 0) + 1
  }

  // Find max votes
  const entries = Object.entries(voteCounts)
  if (entries.length === 0) {
    return { eliminatedPlayerId: null, isTie: false, voteCounts }
  }

  const maxVotes = Math.max(...entries.map(([_, count]) => count))
  const winners = entries.filter(([_, count]) => count === maxVotes)

  // Check for tie
  if (winners.length > 1) {
    return { eliminatedPlayerId: null, isTie: true, voteCounts }
  }

  const [targetId] = winners[0]

  // Check if skip won
  if (targetId === 'skip') {
    return { eliminatedPlayerId: null, isTie: false, voteCounts }
  }

  return { eliminatedPlayerId: targetId, isTie: false, voteCounts }
}

// Get role display name
export function getRoleDisplayName(role: string | null): string {
  if (!role) return 'Unknown'
  return role.charAt(0).toUpperCase() + role.slice(1)
}

// Get detective result (werewolf or townsman)
export function getDetectiveResult(targetRole: string | null): string {
  if (targetRole === 'werewolf') {
    return 'Werewolf'
  }
  return 'Townsman'
}
