import { AuthClient } from '@dfinity/auth-client'
import { HttpAgent } from '@dfinity/agent'
import { api } from './api.js'
import icpUserService from './icpUserService.js'

const network = import.meta.env.VITE_DFX_NETWORK || "local"
const appName = import.meta.env.VITE_APP_NAME || "Bonded"

const identityProvider = network === 'ic'
    ? `https://nfid.one/authenticate/?applicationName=${encodeURIComponent(appName)}#authorize`
    : `https://nfid.one/authenticate/?applicationName=${encodeURIComponent(appName)}#authorize`

const host = network === 'ic' ? "https://icp0.io" : "http://localhost:4943"

export async function authWithNFID() {
    try {
        const authClient = await AuthClient.create()
        
        return new Promise((resolve, reject) => {
            authClient.login({
                identityProvider,
                maxTimeToLive: BigInt(7 * 24 * 60 * 60 * 1000 * 1000 * 1000),
                windowOpenerFeatures: 
                    `left=${window.screen.width/2 - 200},top=${window.screen.height/2 - 300},` +
                    `toolbar=0,location=0,menubar=0,width=400,height=600`,
                onSuccess: async () => {
                    try {
                        const identity = authClient.getIdentity()
                        
                        const agent = new HttpAgent({ identity, host })
                        
                        if (network !== 'ic') {
                            await agent.fetchRootKey().catch(e => {
                                console.warn("Unable to fetch root key. Check to ensure that your local replica is running")
                            })
                        }
                        
                        // Configure the Bonded API service with the new identity
                        api.isAuthenticated = true
                        api.identity = identity
                        api.authClient = authClient
                        await api.createActor()
                        
                        // Initialize ICP user service with the authenticated API
                        icpUserService.api = api
                        await icpUserService.initialize()
                        
                        resolve({ identity, authClient, api })
                    } catch (error) {
                        console.error('NFID authentication success but setup failed:', error)
                        reject(error)
                    }
                },
                onError: (error) => {
                    console.error('NFID authentication failed:', error)
                    reject(error)
                }
            })
        })

    } catch (error) {
        console.error('Failed to create auth client:', error)
        throw error
    }
}

export async function getIdentity() {
    try {
        const authClient = await AuthClient.create()
        
        if (await authClient.isAuthenticated()) {
            const identity = authClient.getIdentity()
            
            const agent = new HttpAgent({ identity, host })
            
            if (network !== 'ic') {
                await agent.fetchRootKey().catch(e => {
                    console.warn("Unable to fetch root key. Check to ensure that your local replica is running")
                    console.error(e)
                })
            }
            
            const principal = identity.getPrincipal().toString()
            
            if (principal === "2vxsx-fae") {
                console.warn("Still using anonymous principal despite being authenticated!")
                return null
            }
            
            // Configure the Bonded API service
            api.isAuthenticated = true
            api.identity = identity
            api.authClient = authClient
            await api.createActor()
            
            // Initialize ICP user service
            icpUserService.api = api
            await icpUserService.initialize()
            
            return { identity, authClient, api }
        }

        return null

    } catch (error) {
        console.error('Error getting identity:', error)
        return null
    }
}

export async function signoutII() {
    try {
        const authClient = await AuthClient.create()
        await authClient.logout()
        
        // Reset Bonded API service
        api.isAuthenticated = false
        api.identity = null
        api.authClient = null
        
        console.log('Successfully signed out')
    } catch (error) {
        console.error('Error signing out:', error)
        return null
    }
}
export async function registerUserWithNFID(fullName, email) {
    try {
        const { identity, authClient, api } = await authWithNFID()
        
        // Register user on the canister
        const regResult = await icpUserService.registerUser()
        
        // Store basic profile data
        const profileData = {
            fullName: fullName.trim(),
            email: email.trim(),
            hasBasicInfo: true,
            timestamp: Date.now(),
        }
        
        await icpUserService.updateUserSettings({
            profile_metadata: JSON.stringify(profileData),
        })
        
        return { identity, authClient, api, regResult }
        
    } catch (error) {
        console.error('Error registering user with NFID:', error)
        throw error
    }
}

