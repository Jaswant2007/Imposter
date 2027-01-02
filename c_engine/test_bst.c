#include "bst.h"

#include <assert.h>
#include <stdio.h>
#include <string.h>

static void verify_bst_invariants(const BSTNode *node, int *prev_key, int *has_prev) {
    if (!node) return;
    verify_bst_invariants(node->left, prev_key, has_prev);

    if (*has_prev) {
        assert(node->key > *prev_key);
    }
    *prev_key = node->key;
    *has_prev = 1;

    int expected_size = 1 + (node->left ? node->left->size : 0) + (node->right ? node->right->size : 0);
    assert(node->size == expected_size);

    verify_bst_invariants(node->right, prev_key, has_prev);
}

static void test_insert_search_select(void) {
    BSTNode *root = NULL;
    int inserted = 0;

    int keys[] = {50, 25, 75, 10, 35, 60, 90};
    const char *words[] = {"Pizza", "Elephant", "Library", "Apple", "Sushi", "Soccer", "Laptop"};
    const char *cats[] = {"Food", "Animals", "Places", "Food", "Food", "Sports", "Tech"};

    for (int i = 0; i < 7; i++) {
        root = bst_insert(root, keys[i], cats[i], words[i], "Hint", &inserted);
        assert(inserted == 1);
    }

    assert(bst_count(root) == 7);
    assert(bst_height(root) == 3);

    int prev = 0, has_prev = 0;
    verify_bst_invariants(root, &prev, &has_prev);

    /* Duplicate key updates in place */
    root = bst_insert(root, 35, "Food", "Ramen", "Noodles", &inserted);
    assert(inserted == 0);
    assert(bst_count(root) == 7);
    const BSTNode *found = bst_search(root, 35);
    assert(found != NULL && strcmp(found->word, "Ramen") == 0 && strcmp(found->hint, "Noodles") == 0);
    assert(bst_search(root, 999) == NULL);

    /* Order-statistic selection must return keys in sorted order: 10, 25, 35, 50, 60, 75, 90 */
    int sorted_keys[] = {10, 25, 35, 50, 60, 75, 90};
    for (int k = 0; k < 7; k++) {
        const BSTNode *kth = bst_select_kth(root, k);
        assert(kth != NULL);
        assert(kth->key == sorted_keys[k]);
    }
    assert(bst_select_kth(root, -1) == NULL);
    assert(bst_select_kth(root, 7) == NULL);

    /* Delete leaf, single-child, and two-child root */
    int deleted = 0;
    root = bst_delete(root, 10, &deleted);
    assert(deleted == 1 && bst_count(root) == 6);
    root = bst_delete(root, 50, &deleted);
    assert(deleted == 1 && bst_count(root) == 5);
    root = bst_delete(root, 999, &deleted);
    assert(deleted == 0 && bst_count(root) == 5);

    prev = 0;
    has_prev = 0;
    verify_bst_invariants(root, &prev, &has_prev);

    /* Category filter */
    BSTNode *food = bst_filter_category(root, "food");
    assert(bst_count(food) == 1); /* Only key 35 remains in Food */
    const BSTNode *f0 = bst_select_kth(food, 0);
    assert(f0 != NULL && strcmp(f0->word, "Ramen") == 0);

    bst_free(food);
    bst_free(root);
    printf("PASS: test_insert_search_select\n");
}

static void test_load_words_file(void) {
    int loaded = 0;
    BSTNode *root = bst_load_file("data/words.txt", &loaded);
    assert(root != NULL);
    assert(loaded >= 50);
    assert(bst_count(root) == loaded);

    int prev = 0, has_prev = 0;
    verify_bst_invariants(root, &prev, &has_prev);

    BSTNode *food = bst_filter_category(root, "Food");
    assert(food != NULL && bst_count(food) >= 5);

    bst_free(food);
    bst_free(root);
    printf("PASS: test_load_words_file (%d words loaded)\n", loaded);
}

int main(void) {
    test_insert_search_select();
    test_load_words_file();
    printf("ALL C BST TESTS PASSED\n");
    return 0;
}
