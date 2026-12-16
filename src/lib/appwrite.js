import { Account, Client, ID, Query, Storage, TablesDB } from 'appwrite';

export const appwriteConfig = Object.freeze({
  endpoint: 'https://sgp.cloud.appwrite.io/v1',
  projectId: '6b220c36001eb3276edc',
  databaseId: '6b221516000f14f24b50',
  profileTableId: '6b2215440031a2eecaec',
  educationTableId: '6b22346d001f78f02375',
  experienceTableId: '6b22358a0038c5c4c040',
  projectsTableId: '6b2236ac0018630e0627',
  galleryTableId: '6b2237560025ddb2437a',
  bucketId: '6b22380c003ac1f8d0d8',
  adminUserId: '6b222e84001b5f36c016',
  adminEmail: 'rabbaniamir969@gmail.com',
  adminUsername: '@amirr'
});

const client = new Client();

client
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId);

export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);

export async function listAllRows(tableId) {
  const rows = [];
  let cursor = '';

  while (true) {
    const queries = [Query.limit(100)];
    if (cursor) queries.push(Query.cursorAfter(cursor));

    const page = await tablesDB.listRows({
      databaseId: appwriteConfig.databaseId,
      tableId,
      queries
    });
    rows.push(...page.rows);

    const nextCursor = page.rows[page.rows.length - 1]?.$id || '';
    if (page.rows.length < 100 || !nextCursor || nextCursor === cursor) break;
    cursor = nextCursor;
  }

  return rows.sort((left, right) => {
    const orderDifference = (Number(left.sort_order) || 0) - (Number(right.sort_order) || 0);
    return orderDifference || String(left.$createdAt).localeCompare(String(right.$createdAt));
  });
}

export function fileViewUrl(fileId) {
  return fileId ? storage.getFileView({
    bucketId: appwriteConfig.bucketId,
    fileId
  }).toString() : '';
}

export { ID };