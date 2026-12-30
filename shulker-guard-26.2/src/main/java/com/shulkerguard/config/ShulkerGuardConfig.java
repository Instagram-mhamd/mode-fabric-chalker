package com.shulkerguard.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.shulkerguard.ShulkerGuardClient;
import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;

public final class ShulkerGuardConfig {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path CONFIG_PATH = FabricLoader.getInstance()
            .getConfigDir()
            .resolve("shulkerguard.json");

    public boolean enableTooltipGrid = true;
    public boolean enableScamAlerts = true;
    public boolean enableHeldHudPreview = true;
    public boolean enableShulkerFinder = true;
    public boolean enableGearInspector = true;
    public boolean enableItemCounter = true;
    public boolean enableSlotBadges = true;
    public boolean showEmptyNotice = true;
    public boolean hideVanillaSummaryLines = false;
    public boolean tintBorderByShulkerColor = true;
    public boolean useArabicAlerts = true;
    public boolean enableArabicTextFix = true;

    private static ShulkerGuardConfig instance = new ShulkerGuardConfig();

    public static ShulkerGuardConfig get() {
        return instance;
    }

    public static void load() {
        if (!Files.exists(CONFIG_PATH)) {
            instance = new ShulkerGuardConfig();
            save();
            return;
        }

        try (Reader reader = Files.newBufferedReader(CONFIG_PATH)) {
            ShulkerGuardConfig loaded = GSON.fromJson(reader, ShulkerGuardConfig.class);
            instance = loaded != null ? loaded : new ShulkerGuardConfig();
        } catch (IOException | RuntimeException e) {
            ShulkerGuardClient.LOGGER.warn("Failed to read shulkerguard.json, using defaults", e);
            instance = new ShulkerGuardConfig();
        }
    }

    public static void save() {
        try {
            Files.createDirectories(CONFIG_PATH.getParent());
            try (Writer writer = Files.newBufferedWriter(CONFIG_PATH)) {
                GSON.toJson(instance, writer);
            }
        } catch (IOException e) {
            ShulkerGuardClient.LOGGER.warn("Failed to save shulkerguard.json", e);
        }
    }
}
