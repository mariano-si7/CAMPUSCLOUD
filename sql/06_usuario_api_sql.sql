-- NOTA: reemplaza <CAMPUSCLOUD_SQL_API_PASSWORD> por una contraseña robusta y usa el mismo valor en SQL_APP_PASSWORD (compose/.env). No publiques credenciales reales.
-- 06_usuario_api_sql.sql: Login, usuario de base de datos y permisos CRUD mínimos para la API en SQL Server
USE master;
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'campuscloud_api_sql')
BEGIN
    CREATE LOGIN [campuscloud_api_sql]
        WITH PASSWORD = N'<CAMPUSCLOUD_SQL_API_PASSWORD>',
        DEFAULT_DATABASE = [CampusCloud],
        CHECK_EXPIRATION = OFF,
        CHECK_POLICY = ON;
END
ELSE
BEGIN
    ALTER LOGIN [campuscloud_api_sql]
        WITH PASSWORD = N'<CAMPUSCLOUD_SQL_API_PASSWORD>',
        DEFAULT_DATABASE = [CampusCloud],
        CHECK_EXPIRATION = OFF,
        CHECK_POLICY = ON;
    ALTER LOGIN [campuscloud_api_sql] ENABLE;
END
GO

USE CampusCloud;
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'campuscloud_api_sql')
BEGIN
    CREATE USER [campuscloud_api_sql] FOR LOGIN [campuscloud_api_sql];
END
GO

IF DATABASE_PRINCIPAL_ID(N'rol_api_sql') IS NULL
BEGIN
    CREATE ROLE [rol_api_sql];
END
GO

GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.Estudiantes TO [rol_api_sql];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.Servicios TO [rol_api_sql];
GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.Solicitudes TO [rol_api_sql];
GO

IF IS_ROLEMEMBER(N'rol_api_sql', N'campuscloud_api_sql') <> 1
BEGIN
    ALTER ROLE [rol_api_sql] ADD MEMBER [campuscloud_api_sql];
END
GO

-- Verificación de login y permisos
SELECT
    sp.name AS login_name,
    sp.is_disabled,
    dp.name AS db_user,
    USER_NAME(drm.role_principal_id) AS role_name
FROM sys.server_principals sp
JOIN CampusCloud.sys.database_principals dp ON sp.sid = dp.sid
LEFT JOIN CampusCloud.sys.database_role_members drm ON dp.principal_id = drm.member_principal_id
WHERE sp.name = N'campuscloud_api_sql';
GO
