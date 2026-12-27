-- CreateTable
CREATE TABLE `revoked_access_tokens` (
    `id` VARCHAR(64) NOT NULL,
    `expires_at` TIMESTAMP(3) NOT NULL,

    INDEX `revoked_access_tokens_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
