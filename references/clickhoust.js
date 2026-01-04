import { createClient } from '@clickhouse/client'

void (async () => {
  const client = createClient({
    url: 'https://wsl6akiw35.ap-northeast-2.aws.clickhouse.cloud:8443',
    username: 'default',
    password: '0ibg.aKdekprm',
  })
  const rows = await client.query({
    query: 'SELECT 1',
    format: 'JSONEachRow',
  })
  console.log('Result: ', await rows.json())
})()