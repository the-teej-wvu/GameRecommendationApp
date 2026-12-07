-- SQL Server procedures used by API/main.py.
-- Run after CreateTables.sql or Data/PopulatingTables/populate.sql.
SET NOCOUNT ON;
GO

-- Bring the older shared schema into line with the app without changing row data.
IF OBJECT_ID(N'dbo.UserGame', N'U') IS NOT NULL
   AND COL_LENGTH(N'dbo.UserGame', N'Status') IS NULL
   AND COL_LENGTH(N'dbo.UserGame', N'OnlineStatus') IS NOT NULL
BEGIN
    EXEC sys.sp_rename N'dbo.UserGame.OnlineStatus', N'Status', N'COLUMN';
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddUser
    @Username VARCHAR(50), @Email VARCHAR(100), @PW VARCHAR(255), @Role VARCHAR(20) = 'user'
AS
BEGIN
    SET NOCOUNT ON;
    IF COLUMNPROPERTY(OBJECT_ID(N'dbo.Users'), N'UserID', 'IsIdentity') = 1
    BEGIN
        INSERT dbo.Users (Username, Email, PW, UserRole, DateJoined)
        OUTPUT inserted.UserID, inserted.Username, inserted.Email, inserted.UserRole, inserted.DateJoined
        VALUES (@Username, @Email, @PW, @Role, SYSDATETIME());
    END
    ELSE
    BEGIN
        DECLARE @NewUserID INT;
        SELECT @NewUserID = ISNULL(MAX(UserID), 0) + 1
        FROM dbo.Users WITH (UPDLOCK, HOLDLOCK);

        INSERT dbo.Users (UserID, Username, Email, PW, UserRole, DateJoined)
        OUTPUT inserted.UserID, inserted.Username, inserted.Email, inserted.UserRole, inserted.DateJoined
        VALUES (@NewUserID, @Username, @Email, @PW, @Role, SYSDATETIME());
    END;
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetUserForLogin @Email VARCHAR(100)
AS BEGIN SET NOCOUNT ON;
    SELECT UserID, Username, Email, PW, UserRole, DateJoined FROM dbo.Users WHERE Email = @Email;
END;
GO

CREATE OR ALTER PROCEDURE dbo.RemoveUser @UserID INT
AS BEGIN SET NOCOUNT ON;
    DELETE FROM dbo.Recommendation WHERE UserID = @UserID;
    DELETE FROM dbo.UserGame WHERE UserID = @UserID;
    DELETE FROM dbo.Users WHERE UserID = @UserID;
    SELECT @@ROWCOUNT AS RowsAffected;
END;
GO

CREATE OR ALTER PROCEDURE dbo.UpdateProfile
    @UserID INT, @Username VARCHAR(50), @Email VARCHAR(100), @PW VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE dbo.Users SET Username=@Username, Email=@Email,
        PW=COALESCE(@PW, PW) WHERE UserID=@UserID;
    SELECT UserID, Username, Email, UserRole, DateJoined FROM dbo.Users WHERE UserID=@UserID;
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetGameLibrary @UserID INT
AS BEGIN SET NOCOUNT ON;
    SELECT g.GameID, g.Title, g.ReleaseYr, g.Publisher, ug.Status, ug.HoursPlayed,
           ug.DateAdded, ug.LastPlayed, ug.Rating
    FROM dbo.UserGame ug JOIN dbo.Game g ON g.GameID=ug.GameID
    WHERE ug.UserID=@UserID ORDER BY g.Title;
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetFavoriteGenre @UserID INT
AS BEGIN SET NOCOUNT ON;
    SELECT TOP (1) ge.GenreID, ge.GenreName, COUNT(*) AS GamesInGenre
    FROM dbo.UserGame ug JOIN dbo.GameGenre gg ON gg.GameID=ug.GameID
    JOIN dbo.Genre ge ON ge.GenreID=gg.GenreID
    WHERE ug.UserID=@UserID GROUP BY ge.GenreID, ge.GenreName
    ORDER BY COUNT(*) DESC, ge.GenreName;
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddUserGame @UserID INT, @GameID INT, @Status VARCHAR(20)
AS BEGIN SET NOCOUNT ON;
    INSERT dbo.UserGame (UserID, GameID, Status) VALUES (@UserID, @GameID, @Status);
END;
GO

CREATE OR ALTER PROCEDURE dbo.RateUserGame @UserID INT, @GameID INT, @Rating INT
AS BEGIN SET NOCOUNT ON;
    UPDATE dbo.UserGame SET Rating=@Rating WHERE UserID=@UserID AND GameID=@GameID;
    SELECT @@ROWCOUNT AS RowsAffected;
END;
GO

CREATE OR ALTER PROCEDURE dbo.LogPlaytime @UserID INT, @GameID INT, @Hours INT
AS BEGIN SET NOCOUNT ON;
    UPDATE dbo.UserGame SET HoursPlayed=HoursPlayed+@Hours, LastPlayed=CAST(SYSDATETIME() AS DATE)
    WHERE UserID=@UserID AND GameID=@GameID;
    SELECT @@ROWCOUNT AS RowsAffected;
END;
GO

CREATE OR ALTER PROCEDURE dbo.UpdateUserGameStatus @UserID INT, @GameID INT, @Status VARCHAR(20)
AS BEGIN SET NOCOUNT ON;
    UPDATE dbo.UserGame SET Status=@Status WHERE UserID=@UserID AND GameID=@GameID;
    SELECT @@ROWCOUNT AS RowsAffected;
END;
GO

CREATE OR ALTER PROCEDURE dbo.RemoveUserGame @UserID INT, @GameID INT
AS BEGIN SET NOCOUNT ON;
    DELETE dbo.UserGame WHERE UserID=@UserID AND GameID=@GameID;
    SELECT @@ROWCOUNT AS RowsAffected;
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddPlatform @PlatName VARCHAR(50), @PlatManufacture VARCHAR(100) = NULL
AS BEGIN SET NOCOUNT ON;
    DECLARE @PlatformID INT = (SELECT ISNULL(MAX(PlatformID),0)+1 FROM dbo.Platform);
    INSERT dbo.Platform (PlatformID, PlatName, PlatManufacture)
    OUTPUT inserted.PlatformID, inserted.PlatName, inserted.PlatManufacture
    VALUES (@PlatformID, @PlatName, @PlatManufacture);
END;
GO

CREATE OR ALTER PROCEDURE dbo.CountGames @PlatformID INT
AS BEGIN SET NOCOUNT ON;
    SELECT p.PlatformID, p.PlatName, COUNT(gp.GameID) AS TotalGames
    FROM dbo.Platform p LEFT JOIN dbo.GamePlatform gp ON gp.PlatformID=p.PlatformID
    WHERE p.PlatformID=@PlatformID GROUP BY p.PlatformID, p.PlatName;
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddDeveloper @DeveloperName VARCHAR(100)
AS BEGIN SET NOCOUNT ON;
    DECLARE @DeveloperID INT = (SELECT ISNULL(MAX(DeveloperID),0)+1 FROM dbo.Developer);
    INSERT dbo.Developer (DeveloperID, DeveloperName)
    OUTPUT inserted.DeveloperID, inserted.DeveloperName
    VALUES (@DeveloperID, @DeveloperName);
END;
GO

CREATE OR ALTER PROCEDURE dbo.ListGamesByDeveloper @DeveloperID INT
AS BEGIN SET NOCOUNT ON;
    SELECT GameID, Title, ReleaseYr, Publisher FROM dbo.Game
    WHERE DeveloperID=@DeveloperID ORDER BY Title;
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddGenre @GenreName VARCHAR(50)
AS BEGIN SET NOCOUNT ON;
    DECLARE @GenreID INT = (SELECT ISNULL(MAX(GenreID),0)+1 FROM dbo.Genre);
    INSERT dbo.Genre (GenreID, GenreName)
    OUTPUT inserted.GenreID, inserted.GenreName
    VALUES (@GenreID, @GenreName);
END;
GO

CREATE OR ALTER PROCEDURE dbo.ListGamesByGenre @GenreID INT
AS BEGIN SET NOCOUNT ON;
    SELECT g.GameID, g.Title, g.ReleaseYr, g.Publisher FROM dbo.Game g
    JOIN dbo.GameGenre gg ON gg.GameID=g.GameID WHERE gg.GenreID=@GenreID ORDER BY g.Title;
END;
GO

CREATE OR ALTER PROCEDURE dbo.SearchGames @Search VARCHAR(150) = NULL, @Limit INT = 50
AS BEGIN SET NOCOUNT ON;
    SELECT TOP (@Limit) g.GameID, g.Title, g.ReleaseYr, g.Publisher,
           AVG(CAST(ug.Rating AS DECIMAL(5,2))) AS AverageRating,
           COUNT(ug.Rating) AS RatingCount
    FROM dbo.Game g LEFT JOIN dbo.UserGame ug ON ug.GameID=g.GameID
    WHERE @Search IS NULL OR g.Title LIKE '%' + @Search + '%'
    GROUP BY g.GameID, g.Title, g.ReleaseYr, g.Publisher ORDER BY g.Title;
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddGame
    @Title VARCHAR(150), @ReleaseYr INT = NULL, @Publisher VARCHAR(100) = NULL,
    @DeveloperID INT, @PlatformID INT, @GenreID INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @GameID INT = (SELECT ISNULL(MAX(GameID),0)+1 FROM dbo.Game);
    BEGIN TRANSACTION;
    INSERT dbo.Game (GameID, Title, ReleaseYr, Publisher, DeveloperID)
    VALUES (@GameID, @Title, @ReleaseYr, @Publisher, @DeveloperID);
    INSERT dbo.GamePlatform (PlatformID, GameID) VALUES (@PlatformID, @GameID);
    INSERT dbo.GameGenre (GameID, GenreID) VALUES (@GameID, @GenreID);
    COMMIT;
    SELECT GameID, Title, ReleaseYr, Publisher, DeveloperID FROM dbo.Game WHERE GameID=@GameID;
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddGamePlatform @GameID INT, @PlatformID INT
AS BEGIN SET NOCOUNT ON;
    INSERT dbo.GamePlatform (PlatformID, GameID) VALUES (@PlatformID, @GameID);
END;
GO

CREATE OR ALTER PROCEDURE dbo.AddGameGenre @GameID INT, @GenreID INT
AS BEGIN SET NOCOUNT ON;
    INSERT dbo.GameGenre (GameID, GenreID) VALUES (@GameID, @GenreID);
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetGameRatings @GameID INT
AS BEGIN SET NOCOUNT ON;
    SELECT Rating FROM dbo.UserGame WHERE GameID=@GameID AND Rating IS NOT NULL ORDER BY Rating DESC;
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetAverageGameRating @GameID INT
AS BEGIN SET NOCOUNT ON;
    SELECT AVG(CAST(Rating AS DECIMAL(5,2))) AS AverageRating,
           COUNT(Rating) AS RatingCount FROM dbo.UserGame WHERE GameID=@GameID;
END;
GO

CREATE OR ALTER PROCEDURE dbo.RefreshRecommendations @UserID INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE dbo.Recommendation WHERE UserID=@UserID;
    WITH FavoriteGenres AS (
        SELECT gg.GenreID, COUNT(*) AS GenreCount FROM dbo.UserGame ug
        JOIN dbo.GameGenre gg ON gg.GameID=ug.GameID WHERE ug.UserID=@UserID
        GROUP BY gg.GenreID
    ), CandidateGames AS (
        SELECT g.GameID, COUNT(DISTINCT fg.GenreID) AS Score,
               AVG(CAST(allRatings.Rating AS DECIMAL(6,2))) AS CommunityScore
        FROM dbo.Game g JOIN dbo.GameGenre gg ON gg.GameID=g.GameID
        JOIN FavoriteGenres fg ON fg.GenreID=gg.GenreID
        LEFT JOIN dbo.UserGame owned ON owned.UserID=@UserID AND owned.GameID=g.GameID
        LEFT JOIN dbo.UserGame allRatings ON allRatings.GameID=g.GameID AND allRatings.Rating IS NOT NULL
        WHERE owned.GameID IS NULL GROUP BY g.GameID
    )
    INSERT dbo.Recommendation (UserID, GameID, Score, CommunityScore, Reason)
    SELECT @UserID, GameID, Score, CommunityScore, 'Matches genres in your library'
    FROM CandidateGames;
END;
GO

CREATE OR ALTER PROCEDURE dbo.RefreshAllRecommendations
AS BEGIN SET NOCOUNT ON;
    DECLARE @UserID INT;
    DECLARE users_cursor CURSOR LOCAL FAST_FORWARD FOR SELECT UserID FROM dbo.Users;
    OPEN users_cursor; FETCH NEXT FROM users_cursor INTO @UserID;
    WHILE @@FETCH_STATUS=0 BEGIN
        EXEC dbo.RefreshRecommendations @UserID;
        FETCH NEXT FROM users_cursor INTO @UserID;
    END;
    CLOSE users_cursor; DEALLOCATE users_cursor;
END;
GO

CREATE OR ALTER PROCEDURE dbo.GetRecommendationsForUser @UserID INT
AS BEGIN SET NOCOUNT ON;
    SELECT r.RecommendationID, r.GameID, g.Title, g.ReleaseYr, g.Publisher,
           r.Score, r.CommunityScore, r.Reason, r.GeneratedAt, r.AcceptRecommendation
    FROM dbo.Recommendation r JOIN dbo.Game g ON g.GameID=r.GameID
    WHERE r.UserID=@UserID ORDER BY r.Score DESC, r.CommunityScore DESC, g.Title;
END;
GO

CREATE OR ALTER PROCEDURE dbo.UpdateRecommendation @UserID INT, @RecommendationID INT, @Accepted BIT
AS BEGIN SET NOCOUNT ON;
    UPDATE dbo.Recommendation SET AcceptRecommendation=@Accepted
    WHERE UserID=@UserID AND RecommendationID=@RecommendationID;
    SELECT @@ROWCOUNT AS RowsAffected;
END;
GO
