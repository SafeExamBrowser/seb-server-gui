<template>
    <v-card>
        <v-toolbar color="transparent" class="ma-3">
            <v-toolbar-title
                tag="h2"
                class="text-headline-small font-weight-black"
            >
                <span :id="titleId">
                    {{ $t("monitoringDetails.monitoringASKDialog.title") }}
                </span>
                <v-btn
                    icon="mdi-refresh"
                    class="mr-2"
                    color="primary"
                    :aria-label="
                        $t('monitoringDetails.monitoringASKDialog.refresh')
                    "
                    @click="handleRefresh"
                />
            </v-toolbar-title>

            <template #append>
                <v-btn
                    icon="mdi-close"
                    class="mr-8"
                    :aria-label="
                        $t('monitoringDetails.monitoringASKDialog.close')
                    "
                    @click="handleClose"
                />
            </template>
        </v-toolbar>

        <v-card-text class="pt-0">
            <LoadingFallbackComponent :loading="loading" :errors="errors">
                <v-row no-gutters>
                    <!-- LEFT: ASK key list + grant footer -->
                    <v-col
                        cols="6"
                        class="d-flex flex-column border-t border-e"
                        style="height: 700px"
                    >
                        <div class="flex-grow-1 overflow-y-auto px-3 pt-4 pb-3">
                            <v-item-group v-model="selectedAskIdx">
                                <v-item
                                    v-for="(ask, index) in askEnriched"
                                    :key="ask.keyValue"
                                    :value="index"
                                >
                                    <template #default="{ isSelected, toggle }">
                                        <AskKeyListItem
                                            :ask="ask"
                                            :selected="isSelected"
                                            class="mb-3"
                                            @select="toggle"
                                        />
                                    </template>
                                </v-item>
                            </v-item-group>
                        </div>

                        <AskGrantFooter
                            v-model="grantKeyInput"
                            :ask="selectedAsk"
                            @grant="handleGrantKey"
                            @remove="handleRemoveGrant"
                        />
                    </v-col>

                    <!-- RIGHT: connections -->
                    <v-col
                        cols="6"
                        class="d-flex flex-column border-t"
                        style="height: 700px"
                    >
                        <div
                            class="d-flex align-center ga-3 px-3 pt-3 mb-3"
                            data-testid="aks-connections-header"
                            :style="hiddenWhenNoKey"
                        >
                            <div
                                class="text-title-large font-weight-bold"
                                data-testid="aks-connections-title"
                            >
                                {{
                                    $t(
                                        "monitoringDetails.monitoringASKDialog.connectionsTitle",
                                    )
                                }}
                            </div>
                            <div
                                class="text-medium-emphasis"
                                data-testid="aks-connections-count"
                            >
                                {{ filteredConnections.length }}
                                {{
                                    filteredConnections.length === 1
                                        ? "connection"
                                        : "connections"
                                }}
                            </div>
                            <v-spacer />
                            <v-select
                                v-model="statusFilter"
                                :items="statusItems"
                                item-title="label"
                                item-value="value"
                                density="compact"
                                variant="outlined"
                                hide-details
                                data-testid="aks-status-filter"
                                :aria-label="
                                    $t(
                                        'monitoringDetails.monitoringASKDialog.statusFilterLabel',
                                    )
                                "
                                style="max-width: 260px"
                            >
                                <template #selection="{ item }">
                                    <v-avatar
                                        v-if="item.color"
                                        :color="item.color"
                                        size="11"
                                        class="mr-2"
                                    />
                                    {{ item.label }}
                                </template>
                                <template
                                    #item="{ props: itemProps, item, index }"
                                >
                                    <v-list-item v-bind="itemProps">
                                        <template v-if="item.color" #prepend>
                                            <v-avatar
                                                :color="item.color"
                                                size="11"
                                            />
                                        </template>
                                        <template #append>
                                            <v-chip
                                                size="x-small"
                                                variant="tonal"
                                            >
                                                {{ item.count }}
                                            </v-chip>
                                        </template>
                                    </v-list-item>
                                    <v-divider
                                        v-if="
                                            item.value === 'ALL' &&
                                            index < statusItems.length - 1
                                        "
                                    />
                                </template>
                            </v-select>
                        </div>

                        <div class="mx-3 mb-3" :style="hiddenWhenNoKey">
                            <v-text-field
                                v-model="searchQuery"
                                data-testid="connections-search-input"
                                density="compact"
                                hide-details
                                append-inner-icon="mdi-magnify"
                                :placeholder="
                                    $t(
                                        'monitoringDetails.monitoringASKDialog.searchText',
                                    )
                                "
                                :aria-label="
                                    $t(
                                        'monitoringDetails.monitoringASKDialog.searchText',
                                    )
                                "
                                type="text"
                                variant="outlined"
                            />
                        </div>

                        <template v-if="isKeySelected">
                            <div class="flex-grow-1 overflow-y-auto px-3">
                                <AskConnectionListItem
                                    v-for="conn in pagedConnections"
                                    :key="conn.id"
                                    :connection="conn"
                                    class="mb-3"
                                    @show="
                                        showConnection(
                                            conn.conn?.connectionToken,
                                        )
                                    "
                                />
                            </div>

                            <div
                                class="d-flex align-center justify-space-between mt-2 px-3"
                            >
                                <div class="text-body-small">
                                    Showing {{ pageStart + 1 }}–{{ pageEnd }} of
                                    {{ totalConnections }}
                                </div>
                                <div class="d-flex ga-2">
                                    <v-btn
                                        :disabled="page === 1"
                                        size="small"
                                        variant="outlined"
                                        @click="page--"
                                    >
                                        Previous
                                    </v-btn>
                                    <v-btn
                                        :disabled="pageEnd >= totalConnections"
                                        size="small"
                                        variant="outlined"
                                        @click="page++"
                                    >
                                        Next
                                    </v-btn>
                                </div>
                            </div>
                        </template>

                        <div
                            v-else
                            class="d-flex flex-column align-center justify-center text-center flex-grow-1 px-3"
                        >
                            <v-icon size="96" class="text-disabled">
                                mdi-cursor-default-click-outline
                            </v-icon>
                            <div
                                class="text-body-large text-medium-emphasis mt-3"
                            >
                                {{
                                    $t(
                                        "monitoringDetails.monitoringASKDialog.selectAskKey",
                                    )
                                }}
                            </div>
                        </div>
                    </v-col>
                </v-row>
            </LoadingFallbackComponent>
        </v-card-text>
    </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import {
    VAvatar,
    VBtn,
    VCard,
    VCardText,
    VChip,
    VCol,
    VDivider,
    VIcon,
    VItem,
    VItemGroup,
    VListItem,
    VRow,
    VSelect,
    VSpacer,
    VTextField,
    VToolbar,
    VToolbarTitle,
} from "vuetify/components";

import LoadingFallbackComponent from "@/components/widgets/loadingFallbackComponent/LoadingFallbackComponent.vue";
import { CLIENT_CONNECTION_STATUS_VALUES } from "@/models/clientConnection.ts";
import { isKnownEnumValue } from "@/models/codecs.ts";
import { ConnectionStatusEnum } from "@/models/seb-server/connectionStatusEnum.ts";
import { useAppSignatureKeyGrantsQuery } from "@/pages/(app)/monitoring/[examId]/api/useAppSignatureKeyGrantsQuery.ts";
import { useAppSignatureKeysQuery } from "@/pages/(app)/monitoring/[examId]/api/useAppSignatureKeysQuery.ts";
import { useClientConnectionsQuery } from "@/pages/(app)/monitoring/[examId]/api/useClientConnectionsQuery.ts";
import { useGrantAppSignatureKeyMutation } from "@/pages/(app)/monitoring/[examId]/api/useGrantAppSignatureKeyMutation.ts";
import { useRemoveAppSignatureKeyGrantMutation } from "@/pages/(app)/monitoring/[examId]/api/useRemoveAppSignatureKeyGrantMutation.ts";
import { toAppErrorOrUndefined } from "@/services/errors/toAppError.ts";
import { notify } from "@/services/notifications/notify.ts";
import {
    CONNECTION_STATUS_DISPLAY_ORDER,
    getConnectionStatusColor,
    getConnectionStatusLabel,
} from "@/utils/monitoringUtils.ts";

import AskConnectionListItem from "./ask/AskConnectionListItem.vue";
import AskGrantFooter from "./ask/AskGrantFooter.vue";
import AskKeyListItem from "./ask/AskKeyListItem.vue";
import type { EnrichedAsk } from "./ask/types.ts";

const props = defineProps<{
    titleId: string;
    examId: number;
}>();

const router = useRouter();
const emit = defineEmits<{
    closeAskDialog: [];
}>();

const { t } = useI18n();

const {
    data: appSignatureKeys,
    isLoading: keysLoading,
    error: keysError,
    refetch: refetchKeys,
} = useAppSignatureKeysQuery(props.examId);
const {
    data: grants,
    isLoading: grantsLoading,
    error: grantsError,
    refetch: refetchGrants,
} = useAppSignatureKeyGrantsQuery(props.examId);

const connectionIds = computed(() =>
    [
        ...new Set(
            (appSignatureKeys.value ?? []).flatMap((key) => [
                ...key.connectionIds.keys(),
            ]),
        ),
    ].sort((a, b) => a - b),
);
const {
    data: connections,
    error: connectionsError,
    refetch: refetchConnections,
} = useClientConnectionsQuery(connectionIds);

const { mutateAsync: grantKey } = useGrantAppSignatureKeyMutation();
const { mutateAsync: removeGrant } = useRemoveAppSignatureKeyGrantMutation();

const loading = computed(() => keysLoading.value || grantsLoading.value);

// a failed refresh keeps what the dialog shows
const errors = computed(() =>
    [
        appSignatureKeys.value ? undefined : keysError.value,
        grants.value ? undefined : grantsError.value,
        connections.value ? undefined : connectionsError.value,
    ].flatMap((error) => toAppErrorOrUndefined(error) ?? []),
);

const selectedAskIdx = ref<number>(-1);
const page = ref(1);
const pageSize = 10;
const searchQuery = ref("");
const statusFilter = ref<"ALL" | ConnectionStatusEnum>("ALL");
const grantKeyInput = ref("");

const isKeySelected = computed(
    () =>
        selectedAskIdx.value >= 0 &&
        selectedAskIdx.value < askEnriched.value.length,
);

const selectedAsk = computed(() =>
    isKeySelected.value ? askEnriched.value[selectedAskIdx.value] : undefined,
);
const selectedConnections = computed(() => selectedAsk.value?.entries ?? []);

const firstConnId = computed<number | undefined>(
    () => selectedConnections.value?.[0]?.id,
);

const hiddenWhenNoKey = computed(() =>
    isKeySelected.value ? undefined : { visibility: "hidden" as const },
);

const allStatuses = Object.values(
    ConnectionStatusEnum,
) as ConnectionStatusEnum[];

// a status this GUI doesn't know counts towards all connections only
const knownStatus = (status?: string) =>
    status !== undefined &&
    isKnownEnumValue(CLIENT_CONNECTION_STATUS_VALUES, status)
        ? ConnectionStatusEnum[status]
        : undefined;

const statusCounts = computed<Record<"ALL" | ConnectionStatusEnum, number>>(
    () => {
        const counts = { ALL: 0 } as Record<
            "ALL" | ConnectionStatusEnum,
            number
        >;

        for (const s of allStatuses) counts[s] = 0;

        const conns = selectedConnections.value ?? [];
        counts.ALL = conns.length;

        for (const c of conns) {
            const status = knownStatus(c.conn?.status);
            if (status !== undefined) {
                counts[status] += 1;
            }
        }
        return counts;
    },
);

const STATUS_FILTER_OPTIONS: Array<"ALL" | ConnectionStatusEnum> = [
    "ALL",
    ...CONNECTION_STATUS_DISPLAY_ORDER,
];

const statusItems = computed(() =>
    STATUS_FILTER_OPTIONS.map((value) => ({
        value,
        label:
            value === "ALL"
                ? t("monitoringDetails.monitoringASKDialog.statuses.ALL")
                : getConnectionStatusLabel(value),
        count: statusCounts.value[value],
        color: value === "ALL" ? undefined : getConnectionStatusColor(value),
    })),
);

async function handleRefresh() {
    await Promise.all([refetchKeys(), refetchGrants(), refetchConnections()]);
}

async function handleGrantKey() {
    const tag = grantKeyInput.value;
    const connectionId = firstConnId.value;
    if (connectionId === undefined || !tag) {
        return;
    }

    try {
        await grantKey({ examId: props.examId, connectionId, tag });
    } catch (error) {
        notify.serverError(error, {
            contextLabel: t(
                "monitoringDetails.monitoringASKDialog.grantKeyButton",
            ),
        });
    }
}

watch(selectedAskIdx, () => {
    page.value = 1;
    searchQuery.value = "";
    statusFilter.value = "ALL";
});
watch([searchQuery, statusFilter], () => {
    page.value = 1;
});

//aks key ordering
const askEnriched = computed(() => {
    const grantsByKey = new Map(
        (grants.value ?? []).map((grant) => [grant.keyValue, grant]),
    );
    const connectionsById = new Map(
        (connections.value ?? []).map((connection) => [
            connection.id,
            connection,
        ]),
    );

    const enriched = (appSignatureKeys.value ?? []).map((ask): EnrichedAsk => {
        const entries = [...ask.connectionIds].map(([id, name]) => ({
            id,
            name,
            conn: connectionsById.get(id),
        }));
        const firstConn = entries[0]?.conn;
        return {
            keyValue: ask.keyValue,
            grant:
                ask.keyValue === undefined
                    ? undefined
                    : grantsByKey.get(ask.keyValue),
            entries,
            sebVersion: firstConn?.clientVersion ?? "",
            osName: firstConn?.clientOsName ?? "",
        };
    });

    return enriched.sort((a, b) => {
        // 1) not granted first
        const aRank = a.grant ? 1 : 0;
        const bRank = b.grant ? 1 : 0;
        if (aRank !== bRank) return aRank - bRank;

        // 2) by connection count
        const ac = a.entries.length;
        const bc = b.entries.length;
        if (ac !== bc) return ac - bc;

        // finally
        return String(a.keyValue ?? "").localeCompare(String(b.keyValue ?? ""));
    });
});

const statusFiltered = computed(() => {
    if (!isKeySelected.value) return [];
    if (statusFilter.value === "ALL") return selectedConnections.value;
    return selectedConnections.value.filter(
        (c) => knownStatus(c.conn?.status) === statusFilter.value,
    );
});

const filteredConnections = computed(() => {
    if (!isKeySelected.value) return [];
    const q = searchQuery.value.trim().toLowerCase();
    if (!q) return statusFiltered.value;
    return statusFiltered.value.filter((c) =>
        (c.name ?? "").toLowerCase().includes(q),
    );
});

const totalConnections = computed(() => filteredConnections.value.length);
const pageStart = computed(() => (page.value - 1) * pageSize);
const pageEnd = computed(() =>
    Math.min(pageStart.value + pageSize, totalConnections.value),
);
const pagedConnections = computed(() =>
    filteredConnections.value.slice(pageStart.value, pageEnd.value),
);

function handleClose() {
    selectedAskIdx.value = -1;
    searchQuery.value = "";
    page.value = 1;
    statusFilter.value = "ALL";
    emit("closeAskDialog");
}

function showConnection(connectionToken?: string) {
    if (!connectionToken) {
        return;
    }

    handleClose();
    void router.push({
        name: "/(app)/monitoring/[examId]/client/[connectionToken]/",
        params: { examId: String(props.examId), connectionToken },
    });
}

const firstConnInfo = computed(() => {
    const first = selectedConnections.value[0]?.conn;
    const os = first?.clientOsName || "";
    const ver = first?.clientVersion || "";
    // SEB version first, then OS version
    return ver || os ? `${ver}${ver && os ? " " : ""}${os}` : "";
});

watch(selectedAsk, (ask) => {
    if (!ask) {
        grantKeyInput.value = "";
        return;
    }
    if (!ask.grant) {
        grantKeyInput.value = firstConnInfo.value || "";
    }
});

watch(firstConnInfo, (val) => {
    if (selectedAsk.value && !selectedAsk.value.grant) {
        grantKeyInput.value = val || "";
    }
});

async function handleRemoveGrant() {
    const grantId = selectedAsk.value?.grant?.id;
    if (grantId === undefined) {
        return;
    }

    try {
        await removeGrant({ examId: props.examId, grantId });
    } catch (error) {
        notify.serverError(error, {
            contextLabel: t(
                "monitoringDetails.monitoringASKDialog.removeGrantButton",
            ),
        });
    }
}
</script>
