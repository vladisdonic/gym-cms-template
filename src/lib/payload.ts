import config from '@payload-config'
import { getPayload } from 'payload'

/**
 * Payload Local API pre frontend (SSG). `getPayload` si inštanciu cachuje sám,
 * opakované volanie nevytvára nové pripojenie k DB.
 */
export const getPayloadClient = () => getPayload({ config })
