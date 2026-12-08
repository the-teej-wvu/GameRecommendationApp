

-- Initial Testing Data for the Game Database

-- SELECT COUNT(*) AS Games      FROM Game;
-- SELECT COUNT(*) AS Developers FROM Developer;
-- SELECT COUNT(*) AS Platforms  FROM Platform;
-- SELECT COUNT(*) AS Genres     FROM Genre;
-- SELECT COUNT(*) AS GamePlats  FROM GamePlatform;

-- SELECT TOP 10 g.Title, g.ReleaseYr, d.DeveloperName
-- FROM Game g
-- JOIN Developer d ON d.DeveloperID = g.DeveloperID
-- ORDER BY g.Title;


-- Shows all 5000 Games Available
-- SELECT * FROM Game;


-- Change the quote text to the system you want to use for testing.  The below query will show all games that are available on the that platform.
SELECT 
    Game.GameID,
    Game.Title,
    Game.ReleaseYr,
    Game.Publisher,
    Developer.DeveloperName,
    Platform.PlatName
FROM Game
INNER JOIN Developer
    ON Game.DeveloperID = Developer.DeveloperID
INNER JOIN GamePlatform
    ON Game.GameID = GamePlatform.GameID
INNER JOIN Platform
    ON GamePlatform.PlatformID = Platform.PlatformID
WHERE Platform.PlatName = 'PC'
ORDER BY Game.Title;


SELECT
    USER_NAME(role_principal_id) AS RoleName,
    USER_NAME(member_principal_id) AS MemberName
FROM sys.database_role_members
WHERE member_principal_id =
    USER_ID('MIST353-SQL-Users');




    SELECT
    c.column_id,
    c.name AS column_name,
    TYPE_NAME(c.user_type_id) AS data_type,
    c.is_nullable,
    c.is_identity,
    dc.definition AS default_value
FROM sys.columns AS c
LEFT JOIN sys.default_constraints AS dc
    ON dc.object_id = c.default_object_id
WHERE c.object_id = OBJECT_ID(N'dbo.UserGame')
ORDER BY c.column_id;


SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'UserGame'
ORDER BY ORDINAL_POSITION;

SELECT DB_NAME() AS current_database;
SELECT name FROM sys.schemas WHERE name = N'dbo';
SELECT name, type_desc
FROM sys.database_principals
WHERE name = N'mist353-webapp-Group4';


GRANT EXECUTE ON SCHEMA::dbo TO [mist353-webapp-Group4];

SELECT DB_NAME() AS current_database;

CREATE USER [mist353-webapp-Group4] FROM EXTERNAL PROVIDER;
GRANT EXECUTE ON SCHEMA::dbo TO [mist353-webapp-Group4];