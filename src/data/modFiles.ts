import JSZip from 'jszip';

export interface ModConfig {
  enableTooltipGrid: boolean;
  enableScamAlerts: boolean;
  enableHeldHudPreview: boolean;
  showEmptyNotice: boolean;
  hideVanillaSummaryLines: boolean;
  tintBorderByShulkerColor: boolean;
  useArabicAlerts: boolean;
  enablePriceRadar: boolean;
  autoLearnPrices: boolean;
  showDailyTrend: boolean;
  minSamplesBeforeRating: number;
}

export const DEFAULT_MOD_CONFIG: ModConfig = {
  enableTooltipGrid: true,
  enableScamAlerts: true,
  enableHeldHudPreview: true,
  showEmptyNotice: true,
  hideVanillaSummaryLines: false,
  tintBorderByShulkerColor: true,
  useArabicAlerts: true,
  enablePriceRadar: true,
  autoLearnPrices: true,
  showDailyTrend: true,
  minSamplesBeforeRating: 3,
};

export interface ModProjectFile {
  path: string;
  language: 'java' | 'json' | 'groovy' | 'yaml' | 'properties' | 'md' | 'text';
  description: string;
  content: string;
}

export const BUILD_WORKFLOW_YAML = `name: Build Shulker Guard (MC 26.2)

on:
  push:
  pull_request:
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Locate build.gradle automatically
        id: locate
        run: |
          if [ -f "build.gradle" ]; then
            echo "dir=." >> "$GITHUB_OUTPUT"
          else
            FOUND="$(find . -maxdepth 4 -name 'build.gradle' -not -path './.git/*' | head -n 1)"
            if [ -z "$FOUND" ]; then
              echo "::error::Could not find build.gradle anywhere in the repository."
              exit 1
            fi
            echo "dir=$(dirname "$FOUND")" >> "$GITHUB_OUTPUT"
          fi

      - name: Set up Java 25
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '25'

      - name: Set up Gradle 9.5.1
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '9.5.1'

      - name: Ensure valid Loom version
        working-directory: \${{ steps.locate.outputs.dir }}
        run: |
          if grep -qE '^loom_version=1\\.17[[:space:]]*$' gradle.properties; then
            sed -i -E 's/^loom_version=1\\.17([[:space:]]*)$/loom_version=1.17.21\\1/' gradle.properties
            echo "Upgraded stale loom_version=1.17 to 1.17.21"
          fi
          grep '^loom_version=' gradle.properties || true

      - name: Build Fabric Mod JAR
        working-directory: \${{ steps.locate.outputs.dir }}
        run: gradle build --no-daemon

      - name: Upload built JAR artifact
        uses: actions/upload-artifact@v4
        with:
          name: shulker-guard-26.2-fabric
          path: |
            \${{ steps.locate.outputs.dir }}/build/libs/*.jar
            !\${{ steps.locate.outputs.dir }}/build/libs/*-sources.jar
          if-no-files-found: error`;

export function getModProjectFiles(config: ModConfig): ModProjectFile[] {
  const configJson = JSON.stringify(config, null, 2);

  return [
    {
      path: '.github/workflows/build.yml',
      language: 'yaml',
      description: 'ملف بناء GitHub Actions التلقائي (يكتشف مجلد build.gradle تلقائياً)',
      content: BUILD_WORKFLOW_YAML,
    },
    {
      path: 'build.gradle',
      language: 'groovy',
      description: 'ملف البناء الرسمي لـ Fabric Loom 1.17.21 وإصدار 26.2',
      content: `plugins {
    id 'net.fabricmc.fabric-loom' version "\${loom_version}"
    id 'maven-publish'
}

version = project.mod_version
group = project.maven_group

base {
    archivesName = project.archives_base_name
}

repositories {
    mavenCentral()
    maven {
        name = 'Fabric'
        url = 'https://maven.fabricmc.net/'
    }
}

dependencies {
    // Minecraft 26.2 ships unobfuscated - no Yarn mappings required
    minecraft "com.mojang:minecraft:\${project.minecraft_version}"
    implementation "net.fabricmc:fabric-loader:\${project.loader_version}"

    // Fabric API for Minecraft 26.2
    implementation "net.fabricmc.fabric-api:fabric-api:\${project.fabric_api_version}"
}

processResources {
    inputs.property "version", project.version
    inputs.property "minecraft_version", project.minecraft_version
    inputs.property "loader_version", project.loader_version

    filesMatching("fabric.mod.json") {
        expand(
            "version": project.version,
            "minecraft_version": project.minecraft_version,
            "loader_version": project.loader_version
        )
    }
}

tasks.withType(JavaCompile).configureEach {
    it.options.release = 25
    it.options.encoding = "UTF-8"
}

java {
    withSourcesJar()
    sourceCompatibility = JavaVersion.VERSION_25
    targetCompatibility = JavaVersion.VERSION_25
}

jar {
    from("LICENSE") {
        rename { "\${it}_\${project.base.archivesName.get()}" }
    }
}`,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      description: 'إصدارات ماينكرافت 26.2 و Fabric Loader و Fabric API',
      content: `# Gradle JVM & Performance
org.gradle.jvmargs=-Xmx2G
org.gradle.parallel=true
org.gradle.configuration-cache=false

# Minecraft 26.2 Unobfuscated Fabric Toolchain
minecraft_version=26.2
loader_version=0.19.3
loom_version=1.17.21
fabric_api_version=0.152.2+26.2

# Mod Metadata
mod_version=1.2.0
maven_group=com.shulkerguard
archives_base_name=shulker-guard`,
    },
    {
      path: 'settings.gradle',
      language: 'groovy',
      description: 'مستودعات Fabric واسم المشروع',
      content: `pluginManagement {
    repositories {
        maven {
            name = 'Fabric'
            url = 'https://maven.fabricmc.net/'
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

rootProject.name = 'shulker-guard'`,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      language: 'properties',
      description: 'إعدادات Gradle Wrapper 9.5.1',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-9.5.1-bin.zip
distributionSha256Sum=bafc141b619ad6350fd975fc903156dd5c151998cc8b058e8c1044ab5f7b031f
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists`,
    },
    {
      path: 'src/main/resources/fabric.mod.json',
      language: 'json',
      description: 'تعريف المود كـ Client-Side لإصدار 26.2',
      content: `{
  "schemaVersion": 1,
  "id": "shulkerguard",
  "version": "\${version}",
  "name": "Shulker Guard",
  "description": "Preview shulker box contents on hover in Auction House (AH) and inventories, with scam detection for misleading names like '1 Ultra' containing paper.",
  "authors": [
    "Shulker Guard"
  ],
  "license": "MIT",
  "environment": "client",
  "entrypoints": {
    "client": [
      "com.shulkerguard.ShulkerGuardClient"
    ]
  },
  "mixins": [
    "shulkerguard.mixins.json"
  ],
  "depends": {
    "fabricloader": ">=\${loader_version}",
    "minecraft": "~\${minecraft_version}",
    "java": ">=25",
    "fabric-api": "*"
  }
}`,
    },
    {
      path: 'src/main/resources/shulkerguard.mixins.json',
      language: 'json',
      description: 'إعداد حقن Mixin في ItemStack',
      content: `{
  "required": true,
  "minVersion": "0.8",
  "package": "com.shulkerguard.mixin",
  "compatibilityLevel": "JAVA_25",
  "client": [
    "ItemStackTooltipImageMixin"
  ],
  "injectors": {
    "defaultRequire": 1
  }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/ShulkerGuardClient.java',
      language: 'java',
      description: 'نقطة دخول المود الأساسية وتسجيل أحداث التولتيب والـ HUD',
      content: `package com.shulkerguard;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import com.shulkerguard.hud.HeldShulkerHud;
import com.shulkerguard.market.AuctionLoreParser;
import com.shulkerguard.market.AuctionScanner;
import com.shulkerguard.market.PriceDatabase;
import com.shulkerguard.tooltip.ShulkerClientTooltipComponent;
import com.shulkerguard.tooltip.ShulkerTooltipData;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.item.v1.ItemTooltipCallback;
import net.fabricmc.fabric.api.client.rendering.v1.ClientTooltipComponentCallback;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Locale;
import java.util.OptionalDouble;

public class ShulkerGuardClient implements ClientModInitializer {
    public static final String MOD_ID = "shulkerguard";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitializeClient() {
        ShulkerGuardConfig.load();
        PriceDatabase.load();

        ClientTooltipComponentCallback.EVENT.register(data -> {
            if (data instanceof ShulkerTooltipData shulkerData) {
                return new ShulkerClientTooltipComponent(shulkerData);
            }
            return null;
        });

        ItemTooltipCallback.EVENT.register((stack, context, type, lines) -> {
            ShulkerGuardConfig config = ShulkerGuardConfig.get();
            boolean ar = config.useArabicAlerts;

            if (ShulkerInspection.isShulkerBox(stack)) {
                appendShulkerInfo(stack, lines, config, ar);
            }
            if (config.enablePriceRadar) {
                appendPriceRadarInfo(stack, lines, config, ar);
            }
        });

        AuctionScanner.register();
        HeldShulkerHud.register();

        LOGGER.info("Shulker Guard v1.2.0 initialized for Minecraft 26.2");
    }

    private static void appendShulkerInfo(
            net.minecraft.world.item.ItemStack stack,
            List<Component> lines,
            ShulkerGuardConfig config,
            boolean ar
    ) {
        ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(stack);

        if (config.hideVanillaSummaryLines && config.enableTooltipGrid) {
            lines.removeIf(line -> {
                if (line.getContents() instanceof TranslatableContents tc) {
                    String key = tc.getKey();
                    return key.startsWith("container.shulkerBox.")
                            || key.equals("item.container.item_count")
                            || key.equals("item.container.more_items");
                }
                return false;
            });
        }

        if (!result.hasContainerComponent()) {
            if (config.showEmptyNotice) {
                String msg = ar
                        ? "السيرفر لم يُرسل بيانات محتوى هذا الشالكر"
                        : "Server did not send container contents";
                lines.add(Component.literal(msg).withStyle(ChatFormatting.DARK_GRAY));
            }
            return;
        }

        if (config.enableScamAlerts && result.isSuspicious()) {
            switch (result.scamStatus()) {
                case JUNK_ONLY -> {
                    String msg = ar
                            ? "⚠ تحذير احتيال! الشالكر يحتوي على خردة فقط: " + result.summaryText()
                            : "⚠ SCAM WARNING! Contains junk only: " + result.summaryText();
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                }
                case EMPTY -> {
                    String msg = ar
                            ? "⚠ تنبيه احتيال! الاسم مغري لكن الشالكر فارغ تماماً!"
                            : "⚠ WARNING! Label claims value but shulker is EMPTY!";
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                }
                case LOW_VALUE_MISMATCH -> {
                    String msg = ar
                            ? "⚠ مشبوه! بالداخل " + result.totalItemCount() + " عنصر فقط: " + result.summaryText()
                            : "⚠ SUSPICIOUS! Only " + result.totalItemCount() + " item(s): " + result.summaryText();
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.GOLD, ChatFormatting.BOLD));
                }
                default -> {
                }
            }
        }

        if (result.filledSlots() == 0) {
            if (config.showEmptyNotice && !result.isSuspicious()) {
                String msg = ar ? "شالكر فارغ (0/27)" : "Empty shulker box (0/27)";
                lines.add(Component.literal(msg).withStyle(ChatFormatting.GRAY));
            }
        } else {
            String msg = ar
                    ? "المحتوى الفعلي: " + result.filledSlots() + "/27 خانة"
                    + (result.summaryText().isEmpty() ? "" : " · " + result.summaryText())
                    : "Contents: " + result.filledSlots() + "/27 slots"
                    + (result.summaryText().isEmpty() ? "" : " · " + result.summaryText());
            lines.add(Component.literal(msg).withStyle(ChatFormatting.AQUA));
        }
    }

    private static void appendPriceRadarInfo(
            net.minecraft.world.item.ItemStack stack,
            List<Component> lines,
            ShulkerGuardConfig config,
            boolean ar
    ) {
        OptionalDouble priceOpt = AuctionLoreParser.parsePrice(stack);
        if (priceOpt.isEmpty()) return;

        PriceDatabase.PriceEvaluation eval = PriceDatabase.evaluate(stack, priceOpt.getAsDouble());
        if (eval == null) return;

        if (eval.rating() == PriceDatabase.DealRating.LEARNING) {
            String msg = ar
                    ? "رادار الأسعار: جارٍ التعلّم (" + eval.totalSamples() + "/" + config.minSamplesBeforeRating + " عروض)"
                    : "Price Radar: Learning (" + eval.totalSamples() + "/" + config.minSamplesBeforeRating + " seen)";
            lines.add(Component.literal(msg).withStyle(ChatFormatting.DARK_AQUA));
            return;
        }

        String medianText = AuctionLoreParser.formatCompact(eval.medianPrice());
        String diffText = String.format(Locale.ROOT, "%+.0f%%", eval.diffPercent());

        String verdictText;
        ChatFormatting verdictColor;
        switch (eval.rating()) {
            case PROFIT_FLIP -> {
                double profit = eval.shopSellTotal() - eval.listedPrice();
                verdictText = ar
                        ? "ربح مضمون من البيع للشوب! (+" + AuctionLoreParser.formatCompact(profit) + ")"
                        : "GUARANTEED SHOP PROFIT! (+" + AuctionLoreParser.formatCompact(profit) + ")";
                verdictColor = ChatFormatting.GREEN;
            }
            case WORSE_THAN_SHOP -> {
                verdictText = ar
                        ? "أغلى من الشوب! اشترِ من /shop بـ " + AuctionLoreParser.formatCompact(eval.shopBuyTotal())
                        : "WORSE THAN SHOP! Buy in /shop for " + AuctionLoreParser.formatCompact(eval.shopBuyTotal());
                verdictColor = ChatFormatting.RED;
            }
            case STEAL_DEAL -> { verdictText = ar ? "صفقة لقطة!" : "STEAL DEAL!"; verdictColor = ChatFormatting.GREEN; }
            case GOOD_DEAL -> { verdictText = ar ? "سعر ممتاز" : "Good Deal"; verdictColor = ChatFormatting.DARK_GREEN; }
            case FAIR -> { verdictText = ar ? "سعر طبيعي" : "Fair Price"; verdictColor = ChatFormatting.YELLOW; }
            case OVERPRICED -> { verdictText = ar ? "أغلى من الطبيعي" : "Overpriced"; verdictColor = ChatFormatting.RED; }
            default -> { return; }
        }

        String mainLine = (eval.rating() == PriceDatabase.DealRating.PROFIT_FLIP || eval.rating() == PriceDatabase.DealRating.WORSE_THAN_SHOP)
                ? (ar ? "مقارنة /shop: " : "/shop Check: ") + verdictText
                : (ar ? "تحليل السعر: " + verdictText + " (" + diffText + " · متوسط السيرفر " + medianText + ")"
                      : "Price Check: " + verdictText + " (" + diffText + " · avg " + medianText + ")");
        lines.add(Component.literal(mainLine).withStyle(verdictColor, ChatFormatting.BOLD));

        if (eval.shopBuyTotal() > 0 || eval.shopSellTotal() > 0) {
            String shopInfo = ar
                    ? "أسعار /shop المحفوظة: شراء " + (eval.shopBuyTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopBuyTotal()) : "—")
                      + " · بيع " + (eval.shopSellTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopSellTotal()) : "—")
                    : "Saved /shop: Buy " + (eval.shopBuyTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopBuyTotal()) : "—")
                      + " · Sell " + (eval.shopSellTotal() > 0 ? AuctionLoreParser.formatCompact(eval.shopSellTotal()) : "—");
            lines.add(Component.literal(shopInfo).withStyle(ChatFormatting.AQUA));
        }

        if (config.showDailyTrend && eval.totalSamples() > 0) {
            String trendPart = "";
            if (eval.dailyTrendPercent() != null) {
                double t = eval.dailyTrendPercent();
                String arrow = t > 1.0 ? "↑" : (t < -1.0 ? "↓" : "→");
                trendPart = ar
                        ? " · اتجاه اليوم: " + arrow + String.format(Locale.ROOT, " %+.0f%%", t)
                        : " · Daily trend: " + arrow + String.format(Locale.ROOT, " %+.0f%%", t);
            }
            String meta = ar
                    ? "تم تعلّم " + eval.totalSamples() + " عرض خلال " + eval.daysTracked() + " يوم" + trendPart
                    : "Learned from " + eval.totalSamples() + " listings over " + eval.daysTracked() + " day(s)" + trendPart;
            lines.add(Component.literal(meta).withStyle(ChatFormatting.GRAY));
        }
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/data/ShulkerInspection.java',
      language: 'java',
      description: 'قراءة DataComponents.CONTAINER وتحليل محاولات الغش في المزاد',
      content: `package com.shulkerguard.data;

import com.shulkerguard.tooltip.ShulkerTooltipData;
import net.minecraft.core.NonNullList;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.ItemContainerContents;
import net.minecraft.world.item.component.ItemLore;
import net.minecraft.world.level.block.ShulkerBoxBlock;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class ShulkerInspection {
    public static final int SLOT_COUNT = 27;
    private static final int DEFAULT_SHULKER_COLOR = 0x976797;

    private static final List<String> HIGH_VALUE_KEYWORDS = List.of(
            "الترا", "ألترا", "إلترا", "ultra",
            "اسطوري", "أسطوري", "legendary", "mythic", "ميثك",
            "كيت", "kit", "فل", "full", "بكج", "bundle",
            "نذرايت", "netherite", "دايموند", "diamond",
            "ايليترا", "إيليترا", "elytra", "توتم", "totem",
            "بيكون", "beacon", "مطرقة", "mace", "سيف", "sword",
            "vip", "mvp", "op", "god", "rare", "نادر", "خارق"
    );

    private static final Set<Item> JUNK_ITEMS = Set.of(
            Items.PAPER, Items.DIRT, Items.COARSE_DIRT, Items.COBBLESTONE,
            Items.STONE, Items.STICK, Items.OAK_PLANKS, Items.SPRUCE_PLANKS,
            Items.ROTTEN_FLESH, Items.STRING, Items.FEATHER, Items.WHEAT_SEEDS,
            Items.SAND, Items.GRAVEL, Items.GLASS_PANE, Items.OAK_BUTTON,
            Items.BONE, Items.ARROW
    );

    public enum ScamStatus {
        NONE,
        EMPTY,
        JUNK_ONLY,
        LOW_VALUE_MISMATCH
    }

    public record InspectionResult(
            NonNullList<ItemStack> items,
            int filledSlots,
            int totalItemCount,
            int accentColorRgb,
            boolean hasContainerComponent,
            boolean claimsHighValue,
            ScamStatus scamStatus,
            String summaryText
    ) {
        public boolean isSuspicious() {
            return scamStatus != ScamStatus.NONE;
        }

        public ShulkerTooltipData toTooltipData() {
            return new ShulkerTooltipData(items, accentColorRgb, isSuspicious(), filledSlots, hasContainerComponent);
        }
    }

    private ShulkerInspection() {
    }

    public static boolean isShulkerBox(ItemStack stack) {
        if (stack.isEmpty()) {
            return false;
        }
        if (stack.getItem() instanceof BlockItem blockItem) {
            return blockItem.getBlock() instanceof ShulkerBoxBlock;
        }
        return false;
    }

    public static int getShulkerColorRgb(ItemStack stack) {
        if (stack.getItem() instanceof BlockItem blockItem && blockItem.getBlock() instanceof ShulkerBoxBlock shulkerBlock) {
            DyeColor color = shulkerBlock.getColor();
            if (color != null) {
                return color.getTextureDiffuseColor() & 0x00FFFFFF;
            }
        }
        return DEFAULT_SHULKER_COLOR;
    }

    public static InspectionResult inspect(ItemStack shulkerStack) {
        NonNullList<ItemStack> items = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY);
        boolean hasContainer = shulkerStack.has(DataComponents.CONTAINER);

        if (hasContainer) {
            ItemContainerContents contents = shulkerStack.getOrDefault(DataComponents.CONTAINER, ItemContainerContents.EMPTY);
            contents.copyInto(items);
        }

        int filledSlots = 0;
        int totalCount = 0;
        boolean allJunk = true;
        Map<String, Integer> itemTotals = new LinkedHashMap<>();

        for (ItemStack slotStack : items) {
            if (slotStack.isEmpty()) continue;
            filledSlots++;
            totalCount += slotStack.getCount();
            if (!JUNK_ITEMS.contains(slotStack.getItem())) {
                allJunk = false;
            }
            itemTotals.merge(slotStack.getHoverName().getString(), slotStack.getCount(), Integer::sum);
        }

        boolean claimsHighValue = hasHighValueLabel(shulkerStack);
        ScamStatus status = ScamStatus.NONE;

        if (hasContainer) {
            if (filledSlots == 0) {
                status = claimsHighValue ? ScamStatus.EMPTY : ScamStatus.NONE;
            } else if (allJunk && (claimsHighValue || filledSlots <= 3)) {
                status = ScamStatus.JUNK_ONLY;
            } else if (claimsHighValue && filledSlots == 1 && totalCount <= 2) {
                status = ScamStatus.LOW_VALUE_MISMATCH;
            }
        }

        return new InspectionResult(
                items,
                filledSlots,
                totalCount,
                getShulkerColorRgb(shulkerStack),
                hasContainer,
                claimsHighValue,
                status,
                buildSummary(itemTotals)
        );
    }

    private static boolean hasHighValueLabel(ItemStack stack) {
        StringBuilder combined = new StringBuilder();
        combined.append(stack.getHoverName().getString()).append(' ');
        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore != null) {
            for (Component line : lore.lines()) {
                combined.append(line.getString()).append(' ');
            }
        }
        String normalized = combined.toString().toLowerCase(Locale.ROOT);
        for (String keyword : HIGH_VALUE_KEYWORDS) {
            if (normalized.contains(keyword)) return true;
        }
        return false;
    }

    private static String buildSummary(Map<String, Integer> totals) {
        if (totals.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        int shown = 0;
        for (Map.Entry<String, Integer> entry : totals.entrySet()) {
            if (shown > 0) sb.append("، ");
            sb.append(entry.getValue()).append("× ").append(entry.getKey());
            shown++;
            if (shown >= 3) break;
        }
        if (totals.size() > 3) sb.append(" +").append(totals.size() - 3);
        return sb.toString();
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/tooltip/ShulkerClientTooltipComponent.java',
      language: 'java',
      description: 'رسم شبكة المحتوى 9×3 باستخدام GuiGraphicsExtractor',
      content: `package com.shulkerguard.tooltip;

import com.shulkerguard.config.ShulkerGuardConfig;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.inventory.tooltip.ClientTooltipComponent;
import net.minecraft.world.item.ItemStack;

public class ShulkerClientTooltipComponent implements ClientTooltipComponent {
    private static final int COLUMNS = 9;
    private static final int ROWS = 3;
    private static final int SLOT_SIZE = 18;
    private static final int PADDING = 5;

    private static final int GRID_WIDTH = COLUMNS * SLOT_SIZE + PADDING * 2;
    private static final int GRID_HEIGHT = ROWS * SLOT_SIZE + PADDING * 2;

    private static final int DANGER_BORDER_COLOR = 0xFFEF4444;
    private static final int DANGER_BG_COLOR = 0xEE2B1014;
    private static final int DEFAULT_BG_COLOR = 0xEE181822;
    private static final int SLOT_BG_COLOR = 0xCC0D0E14;
    private static final int SLOT_BORDER_COLOR = 0x88424658;

    private final ShulkerTooltipData data;

    public ShulkerClientTooltipComponent(ShulkerTooltipData data) {
        this.data = data;
    }

    @Override
    public int getHeight(Font font) {
        return GRID_HEIGHT + 4;
    }

    @Override
    public int getWidth(Font font) {
        return GRID_WIDTH;
    }

    @Override
    public void extractImage(Font font, int x, int y, int width, int height, GuiGraphicsExtractor graphics) {
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        int top = y + 2;

        int borderColor;
        int panelBg;
        if (data.suspicious() && config.enableScamAlerts) {
            borderColor = DANGER_BORDER_COLOR;
            panelBg = DANGER_BG_COLOR;
        } else if (config.tintBorderByShulkerColor) {
            borderColor = 0xFF000000 | data.accentColorRgb();
            panelBg = blendDarkBackground(data.accentColorRgb());
        } else {
            borderColor = 0xFF64748B;
            panelBg = DEFAULT_BG_COLOR;
        }

        graphics.fill(x, top, x + GRID_WIDTH, top + GRID_HEIGHT, panelBg);
        graphics.outline(x, top, GRID_WIDTH, GRID_HEIGHT, borderColor);

        for (int row = 0; row < ROWS; row++) {
            for (int col = 0; col < COLUMNS; col++) {
                int slotIndex = row * COLUMNS + col;
                int slotX = x + PADDING + col * SLOT_SIZE;
                int slotY = top + PADDING + row * SLOT_SIZE;

                graphics.fill(slotX, slotY, slotX + SLOT_SIZE - 1, slotY + SLOT_SIZE - 1, SLOT_BG_COLOR);
                graphics.outline(slotX, slotY, SLOT_SIZE - 1, SLOT_SIZE - 1, SLOT_BORDER_COLOR);

                if (slotIndex < data.items().size()) {
                    ItemStack stack = data.items().get(slotIndex);
                    if (!stack.isEmpty()) {
                        graphics.item(stack, slotX + 1, slotY + 1);
                        graphics.itemDecorations(font, stack, slotX + 1, slotY + 1);
                    }
                }
            }
        }
    }

    private static int blendDarkBackground(int rgb) {
        int r = Math.min(255, ((rgb >> 16) & 0xFF) / 5 + 16);
        int g = Math.min(255, ((rgb >> 8) & 0xFF) / 5 + 16);
        int b = Math.min(255, (rgb & 0xFF) / 5 + 22);
        return (0xF0 << 24) | (r << 16) | (g << 8) | b;
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/tooltip/ShulkerTooltipData.java',
      language: 'java',
      description: 'حامل بيانات محتوى الشالكر للتولتيب',
      content: `package com.shulkerguard.tooltip;

import net.minecraft.core.NonNullList;
import net.minecraft.world.inventory.tooltip.TooltipComponent;
import net.minecraft.world.item.ItemStack;

public record ShulkerTooltipData(
        NonNullList<ItemStack> items,
        int accentColorRgb,
        boolean suspicious,
        int filledSlots,
        boolean hasContainerComponent
) implements TooltipComponent {
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/hud/HeldShulkerHud.java',
      language: 'java',
      description: 'معاينة فورية للشالكر الممسوك باليد خارج المزاد بدون فتحه',
      content: `package com.shulkerguard.hud;

import com.shulkerguard.ShulkerGuardClient;
import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.ItemStack;

public final class HeldShulkerHud {
    private static final int COLUMNS = 9;
    private static final int ROWS = 3;
    private static final int SLOT_SIZE = 18;
    private static final int PADDING = 5;
    private static final int HEADER_HEIGHT = 13;

    private static final int PANEL_WIDTH = COLUMNS * SLOT_SIZE + PADDING * 2;
    private static final int PANEL_HEIGHT = HEADER_HEIGHT + ROWS * SLOT_SIZE + PADDING * 2;

    private HeldShulkerHud() {
    }

    public static void register() {
        HudElementRegistry.attachElementBefore(
                VanillaHudElements.CHAT,
                Identifier.parse(ShulkerGuardClient.MOD_ID + ":held_shulker_hud"),
                HeldShulkerHud::extractHud
        );
    }

    private static void extractHud(GuiGraphicsExtractor graphics, DeltaTracker deltaTracker) {
        ShulkerGuardConfig config = ShulkerGuardConfig.get();
        if (!config.enableHeldHudPreview) return;

        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.gui.screen() != null || mc.gui.hud.isHidden()) return;

        ItemStack held = mc.player.getMainHandItem();
        if (!ShulkerInspection.isShulkerBox(held)) {
            held = mc.player.getOffhandItem();
            if (!ShulkerInspection.isShulkerBox(held)) return;
        }

        ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(held);
        if (!result.hasContainerComponent() && !config.showEmptyNotice) return;

        Font font = mc.font;
        int x = mc.getWindow().getGuiScaledWidth() - PANEL_WIDTH - 10;
        int y = mc.getWindow().getGuiScaledHeight() - PANEL_HEIGHT - 10;

        int borderColor = result.isSuspicious() && config.enableScamAlerts
                ? 0xFFEF4444
                : (config.tintBorderByShulkerColor ? (0xFF000000 | result.accentColorRgb()) : 0xFF64748B);
        int bgColor = result.isSuspicious() && config.enableScamAlerts ? 0xE62B1014 : 0xE612141E;

        graphics.fill(x, y, x + PANEL_WIDTH, y + PANEL_HEIGHT, bgColor);
        graphics.outline(x, y, PANEL_WIDTH, PANEL_HEIGHT, borderColor);

        String titleStr = held.getHoverName().getString();
        if (titleStr.length() > 22) titleStr = titleStr.substring(0, 21) + "…";
        int titleColor = result.isSuspicious() && config.enableScamAlerts ? 0xFFFCA5A5 : 0xFFF1F5F9;
        graphics.text(font, Component.literal(titleStr), x + PADDING, y + 4, titleColor, true);

        int gridTop = y + HEADER_HEIGHT + 2;
        for (int row = 0; row < ROWS; row++) {
            for (int col = 0; col < COLUMNS; col++) {
                int slotIndex = row * COLUMNS + col;
                int slotX = x + PADDING + col * SLOT_SIZE;
                int slotY = gridTop + row * SLOT_SIZE;

                graphics.fill(slotX, slotY, slotX + SLOT_SIZE - 1, slotY + SLOT_SIZE - 1, 0xCC0B0D12);
                graphics.outline(slotX, slotY, SLOT_SIZE - 1, SLOT_SIZE - 1, 0x77424658);

                ItemStack stack = result.items().get(slotIndex);
                if (!stack.isEmpty()) {
                    graphics.item(stack, slotX + 1, slotY + 1);
                    graphics.itemDecorations(font, stack, slotX + 1, slotY + 1);
                }
            }
        }
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/mixin/ItemStackTooltipImageMixin.java',
      language: 'java',
      description: 'حقن المعاينة داخل ItemStack.getTooltipImage()',
      content: `package com.shulkerguard.mixin;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import net.minecraft.world.inventory.tooltip.TooltipComponent;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

import java.util.Optional;

@Mixin(ItemStack.class)
public abstract class ItemStackTooltipImageMixin {

    @Inject(method = "getTooltipImage", at = @At("HEAD"), cancellable = true)
    private void shulkerguard$attachShulkerGrid(CallbackInfoReturnable<Optional<TooltipComponent>> cir) {
        if (!ShulkerGuardConfig.get().enableTooltipGrid) {
            return;
        }

        ItemStack stack = (ItemStack) (Object) this;
        if (!ShulkerInspection.isShulkerBox(stack)) {
            return;
        }

        ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(stack);
        if (!result.hasContainerComponent() && !ShulkerGuardConfig.get().showEmptyNotice) {
            return;
        }

        cir.setReturnValue(Optional.of(result.toTooltipData()));
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/config/ShulkerGuardConfig.java',
      language: 'java',
      description: 'حفظ وتحميل إعدادات المود من ملف JSON',
      content: `package com.shulkerguard.config;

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

    public boolean enableTooltipGrid = ${config.enableTooltipGrid};
    public boolean enableScamAlerts = ${config.enableScamAlerts};
    public boolean enableHeldHudPreview = ${config.enableHeldHudPreview};
    public boolean showEmptyNotice = ${config.showEmptyNotice};
    public boolean hideVanillaSummaryLines = ${config.hideVanillaSummaryLines};
    public boolean tintBorderByShulkerColor = ${config.tintBorderByShulkerColor};
    public boolean useArabicAlerts = ${config.useArabicAlerts};
    public boolean enablePriceRadar = ${config.enablePriceRadar};
    public boolean autoLearnPrices = ${config.autoLearnPrices};
    public boolean showDailyTrend = ${config.showDailyTrend};
    public int minSamplesBeforeRating = ${config.minSamplesBeforeRating};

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
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/market/AuctionLoreParser.java',
      language: 'java',
      description: 'قراءة وتحليل أسعار /ah و /shop (شراء وبيع) بالعربية والإنجليزية',
      content: `package com.shulkerguard.market;

import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.ItemLore;
import java.util.*;
import java.util.regex.*;

public final class AuctionLoreParser {
    private static final List<String> AUCTION_TITLE_KEYWORDS = List.of("auction", "ah", "market", "bidding", "bin", "مزاد", "المزاد", "سوق", "السوق", "عروض");
    private static final List<String> SHOP_TITLE_KEYWORDS = List.of("shop", "store", "merchant", "blocks", "ores", "farming", "food", "mob drops", "شوب", "الشوب", "متجر", "المتجر", "محل", "شراء", "بيع");
    private static final Pattern COLOR_CODE_PATTERN = Pattern.compile("§[0-9a-fk-orx]", Pattern.CASE_INSENSITIVE);
    private static final Pattern LABELED_PRICE_PATTERN = Pattern.compile("(?:price|cost|buy\\\\s*(?:it\\\\s*)?now|bin|bid|starting\\\\s*bid|total|السعر|سعر|التكلفة|مزايدة)\\\\s*[:：\\\\-]?\\\\s*(?:\\\\$|€|£|usd)?\\\\s*([0-9][0-9.,\\\\s]*)\\\\s*([kmbKMB])?", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern SHOP_BUY_PATTERN = Pattern.compile("(?:buy\\\\s*price|buy\\\\s*for|left[\\\\s\\\\-]*click.*?buy|buy|سعر\\\\s*الشراء|للشراء|شراء)\\\\s*[:：\\\\-]?\\\\s*(?:\\\\$|€|£|usd)?\\\\s*([0-9][0-9.,\\\\s]*)\\\\s*([kmbKMB])?", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern SHOP_SELL_PATTERN = Pattern.compile("(?:sell\\\\s*price|sell\\\\s*for|right[\\\\s\\\\-]*click.*?sell|sell|سعر\\\\s*البيع|للبيع|بيع)\\\\s*[:：\\\\-]?\\\\s*(?:\\\\$|€|£|usd)?\\\\s*([0-9][0-9.,\\\\s]*)\\\\s*([kmbKMB])?", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern CURRENCY_PATTERN = Pattern.compile("(?:\\\\$\\\\s*([0-9][0-9.,]*)\\\\s*([kmbKMB])?)|(?:([0-9][0-9.,]*)\\\\s*([kmbKMB])?\\\\s*(?:coins?|coin|عملة|عملات|دولار))", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    public record ShopPrices(double buyPrice, double sellPrice) { public boolean hasAny() { return buyPrice > 0 || sellPrice > 0; } }

    public static boolean isAuctionScreenTitle(Component title) {
        if (title == null) return false;
        String n = stripFormatting(title.getString()).toLowerCase(Locale.ROOT);
        return AUCTION_TITLE_KEYWORDS.stream().anyMatch(n::contains);
    }

    public static boolean isShopScreenTitle(Component title) {
        if (title == null || isAuctionScreenTitle(title)) return false;
        String n = stripFormatting(title.getString()).toLowerCase(Locale.ROOT);
        return SHOP_TITLE_KEYWORDS.stream().anyMatch(n::contains);
    }

    public static Optional<ShopPrices> parseShopPrices(ItemStack stack) {
        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore == null) return Optional.empty();
        double buy = -1, sell = -1;
        for (Component c : lore.lines()) {
            String line = stripFormatting(c.getString()).trim();
            if (buy <= 0) { Matcher mb = SHOP_BUY_PATTERN.matcher(line); if (mb.find()) buy = parseNum(mb.group(1), mb.group(2)); }
            if (sell <= 0) { Matcher ms = SHOP_SELL_PATTERN.matcher(line); if (ms.find()) sell = parseNum(ms.group(1), ms.group(2)); }
        }
        ShopPrices res = new ShopPrices(buy, sell);
        return res.hasAny() ? Optional.of(res) : Optional.empty();
    }

    public static OptionalDouble parsePrice(ItemStack stack) {
        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore == null) return OptionalDouble.empty();
        for (Component c : lore.lines()) {
            Matcher m = LABELED_PRICE_PATTERN.matcher(stripFormatting(c.getString()).trim());
            if (m.find()) { double v = parseNum(m.group(1), m.group(2)); if (v > 0) return OptionalDouble.of(v); }
        }
        for (Component c : lore.lines()) {
            String line = stripFormatting(c.getString()).trim();
            if (line.toLowerCase(Locale.ROOT).contains("page") || line.contains("صفحة")) continue;
            Matcher m = CURRENCY_PATTERN.matcher(line);
            if (m.find()) { double v = parseNum(m.group(1) != null ? m.group(1) : m.group(3), m.group(2) != null ? m.group(2) : m.group(4)); if (v > 0) return OptionalDouble.of(v); }
        }
        return OptionalDouble.empty();
    }

    private static double parseNum(String raw, String suffix) {
        if (raw == null || raw.isBlank()) return -1;
        try {
            double v = Double.parseDouble(raw.replace(" ", "").replace(",", ""));
            if (suffix != null) switch (suffix.toLowerCase(Locale.ROOT)) { case "k" -> v *= 1e3; case "m" -> v *= 1e6; case "b" -> v *= 1e9; }
            return (Double.isFinite(v) && v > 0 && v <= 1e15) ? v : -1;
        } catch (NumberFormatException e) { return -1; }
    }

    public static String stripFormatting(String input) { return input == null ? "" : COLOR_CODE_PATTERN.matcher(input).replaceAll(""); }
    public static String formatCompact(double value) {
        if (value >= 1e9) return String.format(Locale.ROOT, "$%.2fB", value / 1e9);
        if (value >= 1e6) return String.format(Locale.ROOT, "$%.2fM", value / 1e6);
        if (value >= 1e3) return String.format(Locale.ROOT, "$%.1fK", value / 1e3);
        return String.format(Locale.ROOT, "$%.0f", value);
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/market/PriceDatabase.java',
      language: 'java',
      description: 'قاعدة بيانات أسعار /ah و /shop لكل سيرفر مع كشف الربح المضمون من البيع للشوب',
      content: `package com.shulkerguard.market;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.shulkerguard.ShulkerGuardClient;
import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.item.ItemStack;
import java.io.*;
import java.nio.file.*;
import java.time.LocalDate;
import java.util.*;

public final class PriceDatabase {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path DB_PATH = FabricLoader.getInstance().getConfigDir().resolve("shulkerguard_prices.json");
    public enum DealRating { LEARNING, PROFIT_FLIP, STEAL_DEAL, GOOD_DEAL, FAIR, OVERPRICED, WORSE_THAN_SHOP }
    public static final class DailyStat {
        public double min, max, sum; public int count;
        public DailyStat() {}
        public DailyStat(double p) { min = max = sum = p; count = 1; }
        public void record(double p) { min = Math.min(min, p); max = Math.max(max, p); sum += p; count++; }
        public double average() { return count == 0 ? 0 : sum / count; }
    }
    public static final class ShopPriceRecord { public String displayName = ""; public double buyUnitPrice = -1, sellUnitPrice = -1; public long lastSeenMs = 0L; }
    public static final class ItemPriceRecord {
        public String displayName = ""; public int totalSamples = 0; public long lastSeenMs = 0L;
        public List<Double> recentPrices = new ArrayList<>(); public Map<String, DailyStat> dailyHistory = new LinkedHashMap<>();
        public void addObservation(double unitPrice, String label, String dayKey) {
            if (label != null && !label.isBlank()) displayName = label;
            totalSamples++; lastSeenMs = System.currentTimeMillis(); recentPrices.add(unitPrice);
            while (recentPrices.size() > 120) recentPrices.remove(0);
            DailyStat today = dailyHistory.get(dayKey);
            if (today == null) { dailyHistory.put(dayKey, new DailyStat(unitPrice)); while (dailyHistory.size() > 30) dailyHistory.remove(dailyHistory.keySet().iterator().next()); }
            else today.record(unitPrice);
        }
        public double computeMedian() {
            if (recentPrices.isEmpty()) return 0;
            List<Double> s = new ArrayList<>(recentPrices); Collections.sort(s);
            int m = s.size() / 2;
            return s.size() % 2 == 0 ? (s.get(m - 1) + s.get(m)) / 2.0 : s.get(m);
        }
        public Double computeDailyTrendPercent() {
            if (dailyHistory.size() < 2) return null;
            List<DailyStat> stats = new ArrayList<>(dailyHistory.values());
            double prev = stats.get(stats.size() - 2).average();
            return prev <= 0 ? null : ((stats.get(stats.size() - 1).average() - prev) / prev) * 100.0;
        }
    }
    public static final class ServerData { public Map<String, ItemPriceRecord> auctionItems = new HashMap<>(); public Map<String, ShopPriceRecord> shopPrices = new HashMap<>(); }
    public record PriceEvaluation(double listedPrice, double medianPrice, double shopBuyTotal, double shopSellTotal, double diffPercent, int totalSamples, int daysTracked, Double dailyTrendPercent, DealRating rating) {}
    private static final class DatabaseRoot { public Map<String, ServerData> servers = new HashMap<>(); }
    private static DatabaseRoot root = new DatabaseRoot();
    private static boolean dirty = false; private static long lastSaveMs = 0L;

    public static void load() {
        if (!Files.exists(DB_PATH)) { root = new DatabaseRoot(); return; }
        try (Reader r = Files.newBufferedReader(DB_PATH)) {
            DatabaseRoot loaded = GSON.fromJson(r, DatabaseRoot.class);
            root = (loaded != null && loaded.servers != null) ? loaded : new DatabaseRoot();
        } catch (IOException | RuntimeException e) { ShulkerGuardClient.LOGGER.warn("Failed to read price DB", e); root = new DatabaseRoot(); }
    }
    public static void saveIfDirty(boolean force) {
        if (!dirty) return;
        long now = System.currentTimeMillis();
        if (!force && (now - lastSaveMs) < 10_000L) return;
        try {
            Files.createDirectories(DB_PATH.getParent());
            try (Writer w = Files.newBufferedWriter(DB_PATH)) { GSON.toJson(root, w); }
            dirty = false; lastSaveMs = now;
        } catch (IOException e) { ShulkerGuardClient.LOGGER.warn("Failed to save price DB", e); }
    }
    public static String currentServerKey() {
        Minecraft mc = Minecraft.getInstance();
        return (mc.getCurrentServer() != null && mc.getCurrentServer().ip != null) ? mc.getCurrentServer().ip.toLowerCase(Locale.ROOT) : "singleplayer";
    }
    public static String buildBaseShopKey(ItemStack stack) { return BuiltInRegistries.ITEM.getKey(stack.getItem()).toString(); }
    public static String buildItemKey(ItemStack stack) {
        String baseId = buildBaseShopKey(stack);
        if (ShulkerInspection.isShulkerBox(stack)) {
            var info = ShulkerInspection.inspect(stack);
            if (!info.hasContainerComponent() || info.filledSlots() == 0) return "shulker:empty";
            if (info.isSuspicious()) return "shulker:suspicious:" + info.filledSlots();
            String label = AuctionLoreParser.stripFormatting(stack.getHoverName().getString()).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\\\u0600-\\\\u06FF]+", "_").replaceAll("^_+|_+$", "");
            return "shulker:" + (label.isEmpty() ? "filled_" + info.filledSlots() : label);
        }
        return baseId + (stack.getCount() > 1 ? ":unit" : ":single");
    }
    public static void recordShopPrices(ItemStack stack, double totalBuy, double totalSell) {
        if (stack.isEmpty() || (totalBuy <= 0 && totalSell <= 0)) return;
        int c = Math.max(1, stack.getCount());
        ServerData sd = root.servers.computeIfAbsent(currentServerKey(), k -> new ServerData());
        ShopPriceRecord rec = sd.shopPrices.computeIfAbsent(buildBaseShopKey(stack), k -> new ShopPriceRecord());
        rec.displayName = AuctionLoreParser.stripFormatting(stack.getHoverName().getString());
        if (totalBuy > 0) rec.buyUnitPrice = totalBuy / c;
        if (totalSell > 0) rec.sellUnitPrice = totalSell / c;
        rec.lastSeenMs = System.currentTimeMillis();
        dirty = true;
    }
    public static void recordObservation(ItemStack stack, double totalPrice) {
        if (stack.isEmpty() || totalPrice <= 0) return;
        if (ShulkerInspection.isShulkerBox(stack) && ShulkerInspection.inspect(stack).isSuspicious()) return;
        double unit = ShulkerInspection.isShulkerBox(stack) ? totalPrice : totalPrice / Math.max(1, stack.getCount());
        root.servers.computeIfAbsent(currentServerKey(), k -> new ServerData()).auctionItems
                .computeIfAbsent(buildItemKey(stack), k -> new ItemPriceRecord())
                .addObservation(unit, AuctionLoreParser.stripFormatting(stack.getHoverName().getString()), LocalDate.now().toString());
        dirty = true;
    }
    public static PriceEvaluation evaluate(ItemStack stack, double listedTotalPrice) {
        if (stack.isEmpty() || listedTotalPrice <= 0) return null;
        ServerData sd = root.servers.get(currentServerKey());
        int c = Math.max(1, stack.getCount());
        double shopBuy = -1, shopSell = -1;
        if (sd != null && sd.shopPrices != null && !ShulkerInspection.isShulkerBox(stack)) {
            ShopPriceRecord sr = sd.shopPrices.get(buildBaseShopKey(stack));
            if (sr != null) { if (sr.buyUnitPrice > 0) shopBuy = sr.buyUnitPrice * c; if (sr.sellUnitPrice > 0) shopSell = sr.sellUnitPrice * c; }
        }
        ItemPriceRecord rec = (sd == null || sd.auctionItems == null) ? null : sd.auctionItems.get(buildItemKey(stack));
        int min = Math.max(2, ShulkerGuardConfig.get().minSamplesBeforeRating);
        boolean hasAh = rec != null && rec.totalSamples >= min;
        double median = hasAh ? (ShulkerInspection.isShulkerBox(stack) ? rec.computeMedian() : rec.computeMedian() * c) : 0;
        double diff = (hasAh && median > 0) ? ((listedTotalPrice / median) - 1.0) * 100.0 : 0;
        int samples = rec == null ? 0 : rec.totalSamples;
        int days = rec == null ? 0 : rec.dailyHistory.size();
        Double trend = rec == null ? null : rec.computeDailyTrendPercent();
        if (shopSell > 0 && listedTotalPrice < shopSell) return new PriceEvaluation(listedTotalPrice, median, shopBuy, shopSell, ((listedTotalPrice / shopSell) - 1.0) * 100.0, samples, days, trend, DealRating.PROFIT_FLIP);
        if (shopBuy > 0 && listedTotalPrice > shopBuy) return new PriceEvaluation(listedTotalPrice, median, shopBuy, shopSell, ((listedTotalPrice / shopBuy) - 1.0) * 100.0, samples, days, trend, DealRating.WORSE_THAN_SHOP);
        if (hasAh && median > 0) {
            double r = listedTotalPrice / median;
            DealRating dr = r <= 0.75 ? DealRating.STEAL_DEAL : (r <= 0.88 ? DealRating.GOOD_DEAL : (r <= 1.15 ? DealRating.FAIR : DealRating.OVERPRICED));
            return new PriceEvaluation(listedTotalPrice, median, shopBuy, shopSell, diff, samples, days, trend, dr);
        }
        return new PriceEvaluation(listedTotalPrice, 0, shopBuy, shopSell, 0, samples, days, null, DealRating.LEARNING);
    }
}`,
    },
    {
      path: 'src/main/java/com/shulkerguard/market/AuctionScanner.java',
      language: 'java',
      description: 'ماسح سلبي يتعلم أسعار /ah و /shop تلقائياً أثناء التصفح العادي',
      content: `package com.shulkerguard.market;

import com.shulkerguard.config.ShulkerGuardConfig;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;
import java.util.*;

public final class AuctionScanner {
    private static final int SCAN_INTERVAL_TICKS = 10;
    private static final Set<String> SEEN = new HashSet<>();
    private static int ticks = 0, lastScreenId = 0;

    public static void register() { ClientTickEvents.END_CLIENT_TICK.register(AuctionScanner::onClientTick); }

    private static void onClientTick(Minecraft mc) {
        ShulkerGuardConfig cfg = ShulkerGuardConfig.get();
        if (!cfg.enablePriceRadar || !cfg.autoLearnPrices) return;
        PriceDatabase.saveIfDirty(false);
        if (mc.player == null || !(mc.gui.screen() instanceof AbstractContainerScreen<?> screen)) {
            if (lastScreenId != 0) { lastScreenId = 0; SEEN.clear(); PriceDatabase.saveIfDirty(true); }
            return;
        }
        if ((++ticks % SCAN_INTERVAL_TICKS) != 0) return;
        boolean isAh = AuctionLoreParser.isAuctionScreenTitle(screen.getTitle());
        boolean isShop = !isAh && AuctionLoreParser.isShopScreenTitle(screen.getTitle());
        if (!isAh && !isShop) return;
        int id = System.identityHashCode(screen);
        if (id != lastScreenId) { lastScreenId = id; SEEN.clear(); }
        String serverKey = PriceDatabase.currentServerKey();
        for (Slot slot : screen.getMenu().slots) {
            if (slot.container == mc.player.getInventory()) continue;
            ItemStack stack = slot.getItem();
            if (stack.isEmpty()) continue;
            if (isShop) {
                var sp = AuctionLoreParser.parseShopPrices(stack);
                if (sp.isPresent()) {
                    var v = sp.get();
                    String fp = "SHOP|" + serverKey + "|" + slot.index + "|" + PriceDatabase.buildBaseShopKey(stack) + "|" + Math.round(v.buyPrice()) + "|" + Math.round(v.sellPrice());
                    if (SEEN.add(fp)) PriceDatabase.recordShopPrices(stack, v.buyPrice(), v.sellPrice());
                }
                continue;
            }
            var p = AuctionLoreParser.parsePrice(stack);
            if (p.isEmpty()) continue;
            String fp = "AH|" + serverKey + "|" + slot.index + "|" + PriceDatabase.buildItemKey(stack) + "|" + stack.getCount() + "|" + Math.round(p.getAsDouble());
            if (SEEN.add(fp)) PriceDatabase.recordObservation(stack, p.getAsDouble());
        }
    }
}`,
    },
    {
      path: 'config-preset/shulkerguard.json',
      language: 'json',
      description: 'نسخة جاهزة من ملف الإعدادات حسب خياراتك الحالية',
      content: configJson,
    },
    {
      path: 'src/main/resources/assets/shulkerguard/lang/ar_sa.json',
      language: 'json',
      description: 'الترجمة العربية لرسائل التحذير والمحتوى',
      content: `{
  "shulkerguard.scam.junk_only": "⚠ تحذير احتيال: يحتوي على خردة فقط (%s)!",
  "shulkerguard.scam.empty": "⚠ تنبيه: هذا الشالكر فارغ تماماً!",
  "shulkerguard.scam.low_count": "⚠ مشبوه: الاسم يوحي بقيمة عالية لكن بالداخل %s عنصر فقط (%s)",
  "shulkerguard.info.filled": "المحتوى الفعلي: %s/27 خانة مملوءة",
  "shulkerguard.info.empty": "شالكر فارغ (0/27)",
  "shulkerguard.info.hidden": "السيرفر لم يُرسل بيانات محتوى هذا الشالكر",
  "shulkerguard.hud.title": "محتوى الشالكر الممسوك"
}`,
    },
    {
      path: 'src/main/resources/assets/shulkerguard/lang/en_us.json',
      language: 'json',
      description: 'الترجمة الإنجليزية لرسائل التحذير والمحتوى',
      content: `{
  "shulkerguard.scam.junk_only": "⚠ SCAM WARNING: Contains junk only (%s)!",
  "shulkerguard.scam.empty": "⚠ WARNING: This shulker box is completely EMPTY!",
  "shulkerguard.scam.low_count": "⚠ SUSPICIOUS: Label claims high value, only %s item(s) inside (%s)",
  "shulkerguard.info.filled": "Contents: %s/27 slots used",
  "shulkerguard.info.empty": "Empty shulker box (0/27)",
  "shulkerguard.info.hidden": "Server did not send container contents",
  "shulkerguard.hud.title": "Held Shulker"
}`,
    },
    {
      path: 'README.md',
      language: 'md',
      description: 'شرح المشروع وخطوات البناء على GitHub',
      content: `# Shulker Guard — مود كشف محتوى الشالكر بوكس (Minecraft 26.2 Fabric)

مود عميل (**Client-Side**) مخصص لماينكرافت **26.2** يكشف المحتوى الحقيقي لأي **Shulker Box** بمجرد تمرير الماوس عليه داخل **المزاد (AH / Auction House)** أو أي صندوق أو داخل الحقيبة، مع نظام **كشف الغش والاحتيال**.

## خطوات البناء على GitHub Actions
1. أنشئ مستودعاً جديداً (Repository) على GitHub.
2. ارفع جميع الملفات والمجلدات (مع مجلد \`.github/workflows/build.yml\`).
3. ادخل إلى تبويب **Actions** وانتظر انتهاء البناء بالعلامة الخضراء.
4. حمّل ملف \`shulker-guard-26.2-fabric\` من قسم **Artifacts**.
5. فك الضغط وضع ملف \`.jar\` داخل \`.minecraft/mods\` مع **Fabric Loader 0.19.3+** و **Fabric API 0.152.2+26.2**.`,
    },
    {
      path: '.gitignore',
      language: 'text',
      description: 'استثناء ملفات البناء المؤقتة من Git',
      content: `.gradle/
build/
out/
.idea/
*.iml
.vscode/
run/
logs/
.DS_Store`,
    },
    {
      path: 'LICENSE',
      language: 'text',
      description: 'رخصة MIT مفتوحة المصدر',
      content: `MIT License

Copyright (c) 2026 Shulker Guard

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
    },
  ];
}

export async function downloadModZip(config: ModConfig): Promise<void> {
  const zip = new JSZip();
  const files = getModProjectFiles(config);

  // Place files directly at ZIP root so .github/workflows/build.yml stays at repository root on upload
  for (const file of files) {
    zip.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'shulker-guard-26.2.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
