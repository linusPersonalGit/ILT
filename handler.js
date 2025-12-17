const AWS = require('aws-sdk');
const db = new AWS.DynamoDB.DocumentClient();

exports.nextQuestion = async (event) => {
  const gameCode = "1234"; // Mocked, this would have to be queried for in reality
  
  // 1. Find all players in this game
  const players = await db.query({
    TableName: "GameTable",
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
    ExpressionAttributeValues: {
      ":pk": `GAME#${gameCode}`,
      ":sk": "PLAYER#"
    }
  }).promise();

  // 2. Prepare the broadcast tool
  const gateway = new AWS.ApiGatewayManagementApi({
    endpoint: event.requestContext.domainName + '/' + event.requestContext.stage
  });

  // 3. Loop through players and push the data
  const broadcast = players.Items.map(async (player) => {
    return gateway.postToConnection({
      ConnectionId: player.ConnectionId,
      Data: JSON.stringify({ questionId: "Q2", text: "New Question!" })
    }).promise();
  });

  await Promise.all(broadcast);
  
  return { statusCode: 200 };
};

exports.connect = async (event) => {
    const connectionId = event.requestContext.connectionId;
    const gameCode = "1234"; 
  
    await db.put({
      TableName: "GameTable",
      Item: {
        PK: `GAME#${gameCode}`,
        SK: `PLAYER#${connectionId}`,
        ConnectionId: connectionId,
        ConnectedAt: Date.now()
      }
    }).promise();
  
    return { statusCode: 200 };
  };
  
exports.disconnect = async (event) => {
    const connectionId = event.requestContext.connectionId;
    const gameCode = "1234"; 
  
    await db.delete({
      TableName: "GameTable",
      Key: {
        PK: `GAME#${gameCode}`,
        SK: `PLAYER#${connectionId}`
      }
    }).promise();
  
    return { statusCode: 200 };
  };