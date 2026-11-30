import { cache } from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://cmcserver-gifu.onrender.com';

// The static demo build (scripts/build-demo.mjs) renders from the saved API
// snapshot instead of the live backend.
const fetchData: typeof fetch = process.env.STATIC_EXPORT
  ? async (input) => {
      const path = String(input).slice(BASE_URL.length + 1)
      return new Response(readFileSync(join(process.cwd(), 'demo-data/api', path)))
    }
  : fetch

export const getWallets = cache(async () => {
  const res = await fetchData(`${BASE_URL}/wallets`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch wallets')
  return res.json()
})

export const getCryptocurrencies = cache(async () => {
  const res = await fetchData(`${BASE_URL}/cryptocurrencies`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch cryptocurrencies')
  return res.json()
})

export const getAssets = cache(async () => {
  const res = await fetchData(`${BASE_URL}/assets`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch assets')
  return res.json()
})

export const getTransactions = cache(async () => {
  const res = await fetchData(`${BASE_URL}/transactions`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch transactions')
  return res.json()
})

export const getProposals = cache(async () => {
  const res = await fetchData(`${BASE_URL}/proposals`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch proposals')
  return res.json()
})

export const getAddresses = cache(async () => {
  const res = await fetchData(`${BASE_URL}/addresses`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch addresses')
  return res.json()
})

export const getGroups = cache(async () => {
  const res = await fetchData(`${BASE_URL}/groups`, {
    next: { revalidate: 300 }
  })
  if (!res.ok) throw new Error('Failed to fetch groups')
  return res.json()
})

export const getWallet = cache(async (id: string) => {
  const res = await fetchData(`${BASE_URL}/wallet/${id}`, {
    next: { revalidate: 300 }
  })
  
  if (!res.ok) {
    throw new Error(`Failed to fetch wallet: ${res.status} ${res.statusText}`)
  }
  
  const data = await res.json() 
  
  if (data && typeof data === 'object' && Object.keys(data).length === 0) {
    throw new Error('Wallet not found')
  }
  
  return data
})
