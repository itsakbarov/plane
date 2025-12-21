import pytest
import json
import uuid
from datetime import date
from unittest.mock import Mock, patch, MagicMock
from plane.bgtasks.issue_activities_task import (
    extract_ids,
    track_name,
    track_description,
    track_parent,
    track_priority,
    track_state,
    track_target_date,
    track_start_date,
    track_labels,
    track_assignees,
    track_estimate_points,
    track_archive_at,
    track_closed_to,
    create_issue_activity,
    update_issue_activity,
    delete_issue_activity,
    create_comment_activity,
    update_comment_activity,
    delete_comment_activity,
    issue_activity,
)


@pytest.mark.unit
class TestExtractIds:
    """Test the extract_ids utility function"""

    def test_extract_ids_with_primary_key(self):
        """Test extract_ids when primary key exists"""
        data = {"label_ids": ["uuid1", "uuid2", "uuid3"]}
        result = extract_ids(data, "label_ids", "labels")
        
        assert result == {"uuid1", "uuid2", "uuid3"}

    def test_extract_ids_with_fallback_key(self):
        """Test extract_ids when primary key doesn't exist but fallback does"""
        data = {"labels": ["uuid1", "uuid2"]}
        result = extract_ids(data, "label_ids", "labels")
        
        assert result == {"uuid1", "uuid2"}

    def test_extract_ids_with_both_keys(self):
        """Test extract_ids prefers primary key over fallback"""
        data = {"label_ids": ["uuid1", "uuid2"], "labels": ["uuid3", "uuid4"]}
        result = extract_ids(data, "label_ids", "labels")
        
        assert result == {"uuid1", "uuid2"}

    def test_extract_ids_with_none_data(self):
        """Test extract_ids with None data"""
        result = extract_ids(None, "label_ids", "labels")
        assert result == set()

    def test_extract_ids_with_empty_data(self):
        """Test extract_ids with empty dict"""
        data = {}
        result = extract_ids(data, "label_ids", "labels")
        assert result == set()

    def test_extract_ids_with_empty_lists(self):
        """Test extract_ids with empty lists"""
        data = {"label_ids": []}
        result = extract_ids(data, "label_ids", "labels")
        assert result == set()


@pytest.mark.unit
class TestTrackName:
    """Test the track_name function"""

    def test_track_name_with_change(self):
        """Test track_name when name changes"""
        requested_data = {"name": "New Issue Name"}
        current_instance = {"name": "Old Issue Name"}
        issue_activities = []
        
        track_name(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.issue_id == "issue_id"
        assert activity.actor_id == "actor_id"
        assert activity.verb == "updated"
        assert activity.old_value == "Old Issue Name"
        assert activity.new_value == "New Issue Name"
        assert activity.field == "name"
        assert activity.project_id == "project_id"
        assert activity.workspace_id == "workspace_id"
        assert activity.comment == "updated name to"
        assert activity.epoch == "epoch"

    def test_track_name_no_change(self):
        """Test track_name when name doesn't change"""
        requested_data = {"name": "Issue Name"}
        current_instance = {"name": "Issue Name"}
        issue_activities = []
        
        track_name(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 0

    def test_track_name_missing_in_requested(self):
        """Test track_name when name missing in requested data"""
        requested_data = {}
        current_instance = {"name": "Issue Name"}
        issue_activities = []
        
        track_name(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 0


@pytest.mark.unit
class TestTrackPriority:
    """Test the track_priority function"""

    def test_track_priority_with_change(self):
        """Test track_priority when priority changes"""
        requested_data = {"priority": "urgent"}
        current_instance = {"priority": "low"}
        issue_activities = []
        
        track_priority(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "priority"
        assert activity.old_value == "low"
        assert activity.new_value == "urgent"
        assert activity.comment == "updated priority to"

    def test_track_priority_no_change(self):
        """Test track_priority when priority doesn't change"""
        requested_data = {"priority": "high"}
        current_instance = {"priority": "high"}
        issue_activities = []
        
        track_priority(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 0


@pytest.mark.unit
class TestTrackDescription:
    """Test the track_description function"""

    @patch('plane.bgtasks.issue_activities_task.IssueActivity')
    @patch('plane.bgtasks.issue_activities_task.timezone')
    def test_track_description_with_change_no_recent_activity(self, mock_timezone, MockIssueActivity):
        """Test track_description when description changes and no recent similar activity"""
        mock_now = Mock()
        mock_timezone.now.return_value = mock_now
        mock_now.return_value = date(2023, 12, 15)
        
        # Mock that there's no recent activity
        mock_last_activity = Mock()
        MockIssueActivity.objects.filter.return_value.order_by.return_value.first.return_value = mock_last_activity
        
        requested_data = {"description_html": "<p>New description</p>"}
        current_instance = {"description_html": "<p>Old description</p>"}
        issue_activities = []
        
        track_description(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        # Should create a new activity since no recent similar activity
        assert MockIssueActivity.call_count == 1

    @patch('plane.bgtasks.issue_activities_task.IssueActivity')
    @patch('plane.bgtasks.issue_activities_task.timezone')
    def test_track_description_with_change_recent_same_actor(self, mock_timezone, MockIssueActivity):
        """Test track_description when description changes but recent same actor activity exists"""
        mock_now = Mock()
        mock_timezone.now.return_value = mock_now
        mock_now.return_value = date(2023, 12, 15)
        
        # Mock that there's recent activity from same actor
        mock_last_activity = Mock()
        mock_last_activity.field = "description"
        mock_last_activity.actor_id = "actor_id"
        mock_last_activity.save = Mock()
        MockIssueActivity.objects.filter.return_value.order_by.return_value.first.return_value = mock_last_activity
        
        requested_data = {"description_html": "<p>New description</p>"}
        current_instance = {"description_html": "<p>Old description</p>"}
        issue_activities = []
        
        track_description(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        # Should update existing activity, not create new one
        assert MockIssueActivity.call_count == 0
        mock_last_activity.save.assert_called_once_with(update_fields=["created_at"])
        mock_timezone.now.assert_called_once()


@pytest.mark.unit
class TestTrackParent:
    """Test the track_parent function"""

    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    @patch('plane.bgtasks.issue_activities_task.Issue')
    def test_track_parent_with_change(self, MockIssue, mock_is_valid_uuid):
        """Test track_parent when parent changes"""
        mock_is_valid_uuid.return_value = True
        
        # Mock parent issues
        old_parent = Mock()
        old_parent.id = "old_parent_id"
        old_parent.project.identifier = "PROJ"
        old_parent.sequence_id = "001"
        
        new_parent = Mock()
        new_parent.id = "new_parent_id"
        new_parent.project.identifier = "PROJ"
        new_parent.sequence_id = "002"
        
        MockIssue.objects.filter.side_effect = [
            Mock(first=Mock(return_value=old_parent)),
            Mock(first=Mock(return_value=new_parent))
        ]
        
        requested_data = {"parent_id": "new_parent_id"}
        current_instance = {"parent_id": "old_parent_id"}
        issue_activities = []
        
        track_parent(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "parent"
        assert activity.old_value == "PROJ-001"
        assert activity.new_value == "PROJ-002"
        assert activity.old_identifier == "old_parent_id"
        assert activity.new_identifier == "new_parent_id"

    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    def test_track_parent_invalid_uuid(self, mock_is_valid_uuid):
        """Test track_parent with invalid UUID"""
        mock_is_valid_uuid.return_value = False
        
        requested_data = {"parent_id": "invalid_uuid"}
        current_instance = {"parent_id": "old_parent_id"}
        issue_activities = []
        
        track_parent(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 0


@pytest.mark.unit
class TestTrackState:
    """Test the track_state function"""

    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    @patch('plane.bgtasks.issue_activities_task.State')
    def test_track_state_with_change(self, MockState, mock_is_valid_uuid):
        """Test track_state when state changes"""
        mock_is_valid_uuid.return_value = True
        
        # Mock states
        old_state = Mock()
        old_state.id = "old_state_id"
        old_state.name = "To Do"
        
        new_state = Mock()
        new_state.id = "new_state_id"
        new_state.name = "In Progress"
        
        MockState.objects.filter.side_effect = [
            Mock(first=Mock(return_value=old_state)),
            Mock(first=Mock(return_value=new_state))
        ]
        
        requested_data = {"state_id": "new_state_id"}
        current_instance = {"state_id": "old_state_id"}
        issue_activities = []
        
        track_state(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "state"
        assert activity.old_value == "To Do"
        assert activity.new_value == "In Progress"
        assert activity.old_identifier == "old_state_id"
        assert activity.new_identifier == "new_state_id"


@pytest.mark.unit
class TestTrackLabels:
    """Test the track_labels function"""

    @patch('plane.bgtasks.issue_activities_task.Label')
    def test_track_labels_added_and_removed(self, MockLabel):
        """Test track_labels when labels are added and removed"""
        # Mock labels
        label1 = Mock()
        label1.id = "label1_id"
        label1.name = "Bug"
        
        label2 = Mock()
        label2.id = "label2_id"
        label2.name = "Feature"
        
        label3 = Mock()
        label3.id = "label3_id"
        label3.name = "Enhancement"
        
        MockLabel.objects.get.side_effect = [label1, label3]
        
        requested_data = {"label_ids": ["label1_id", "label3_id"]}
        current_instance = {"label_ids": ["label1_id", "label2_id"]}
        issue_activities = []
        
        track_labels(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        # Should have 2 activities: added label3, removed label2
        assert len(issue_activities) == 2
        
        # Check added activity
        added_activity = next((a for a in issue_activities if a.comment == "added label "), None)
        assert added_activity is not None
        assert added_activity.new_value == "Enhancement"
        assert added_activity.new_identifier == "label3_id"
        assert added_activity.old_value == ""

    @patch('plane.bgtasks.issue_activities_task.Label')
    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    def test_track_labels_invalid_uuid(self, mock_is_valid_uuid, MockLabel):
        """Test track_labels with invalid UUID"""
        mock_is_valid_uuid.return_value = False
        
        requested_data = {"label_ids": ["invalid_uuid"]}
        current_instance = {"label_ids": []}
        issue_activities = []
        
        track_labels(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        # Should not create activities for invalid UUIDs
        assert len(issue_activities) == 0


@pytest.mark.unit
class TestTrackAssignees:
    """Test the track_assignees function"""

    @patch('plane.bgtasks.issue_activities_task.IssueSubscriber')
    @patch('plane.bgtasks.issue_activities_task.User')
    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    def test_track_assignees_added_and_removed(self, mock_is_valid_uuid, MockUser, MockIssueSubscriber):
        """Test track_assignees when assignees are added and removed"""
        mock_is_valid_uuid.return_value = True
        
        # Mock users
        user1 = Mock()
        user1.id = "user1_id"
        user1.display_name = "John Doe"
        
        user2 = Mock()
        user2.id = "user2_id"
        user2.display_name = "Jane Smith"
        
        MockUser.objects.get.return_value = user1
        
        requested_data = {"assignee_ids": ["user1_id"]}
        current_instance = {"assignee_ids": ["user1_id", "user2_id"]}
        issue_activities = []
        
        track_assignees(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        # Should have activities for removed assignee
        activities = [a for a in issue_activities if "assignee" in str(a)]
        assert len(activities) >= 1
        
        # Check that IssueSubscriber bulk_create was called
        MockIssueSubscriber.objects.bulk_create.assert_called_once()


@pytest.mark.unit
class TestTrackTargetDate:
    """Test the track_target_date function"""

    def test_track_target_date_with_change(self):
        """Test track_target_date when target date changes"""
        requested_data = {"target_date": "2023-12-25"}
        current_instance = {"target_date": "2023-12-20"}
        issue_activities = []
        
        track_target_date(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "target_date"
        assert activity.old_value == "2023-12-20"
        assert activity.new_value == "2023-12-25"

    def test_track_target_date_from_none(self):
        """Test track_target_date when target date is set from None"""
        requested_data = {"target_date": "2023-12-25"}
        current_instance = {"target_date": None}
        issue_activities = []
        
        track_target_date(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.old_value == ""
        assert activity.new_value == "2023-12-25"

    def test_track_target_date_to_none(self):
        """Test track_target_date when target date is set to None"""
        requested_data = {"target_date": None}
        current_instance = {"target_date": "2023-12-25"}
        issue_activities = []
        
        track_target_date(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.old_value == "2023-12-25"
        assert activity.new_value == ""


@pytest.mark.unit
class TestTrackStartDate:
    """Test the track_start_date function"""

    def test_track_start_date_with_change(self):
        """Test track_start_date when start date changes"""
        requested_data = {"start_date": "2023-12-20"}
        current_instance = {"start_date": "2023-12-15"}
        issue_activities = []
        
        track_start_date(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "start_date"
        assert activity.old_value == "2023-12-15"
        assert activity.new_value == "2023-12-20"
        assert activity.comment == "updated start date to "


@pytest.mark.unit
class TestTrackArchiveAt:
    """Test the track_archive_at function"""

    def test_track_archive_at_archived(self):
        """Test track_archive_at when issue is archived"""
        requested_data = {"archived_at": "2023-12-15T10:00:00Z"}
        current_instance = {"archived_at": None}
        issue_activities = []
        
        track_archive_at(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "archived_at"
        assert activity.old_value is None
        assert activity.new_value == "manual_archive"
        assert activity.comment == "Actor has archived issue"

    def test_track_archive_at_automation(self):
        """Test track_archive_at when issue is archived by automation"""
        requested_data = {"archived_at": "2023-12-15T10:00:00Z", "automation": True}
        current_instance = {"archived_at": None}
        issue_activities = []
        
        track_archive_at(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.new_value == "archive"
        assert activity.comment == "Plane has archived issue"

    def test_track_archive_at_restored(self):
        """Test track_archive_at when issue is restored"""
        requested_data = {"archived_at": None}
        current_instance = {"archived_at": "2023-12-15T10:00:00Z"}
        issue_activities = []
        
        track_archive_at(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.old_value == "archive"
        assert activity.new_value == "restore"
        assert activity.comment == "has restored issue"


@pytest.mark.unit
class TestCommentActivities:
    """Test comment activity tracking functions"""

    def test_create_comment_activity(self):
        """Test create_comment_activity function"""
        requested_data = json.dumps({
            "comment_html": "<p>New comment</p>",
            "id": "comment_id"
        })
        current_instance = "{}"
        issue_activities = []
        
        create_comment_activity(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "comment"
        assert activity.verb == "created"
        assert activity.comment == "created a comment"
        assert activity.new_value == "<p>New comment</p>"
        assert activity.new_identifier == "comment_id"
        assert activity.issue_comment_id == "comment_id"

    def test_update_comment_activity_with_change(self):
        """Test update_comment_activity when comment changes"""
        requested_data = json.dumps({
            "comment_html": "<p>Updated comment</p>",
            "id": "comment_id"
        })
        current_instance = json.dumps({
            "comment_html": "<p>Original comment</p>",
            "id": "comment_id"
        })
        issue_activities = []
        
        update_comment_activity(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.verb == "updated"
        assert activity.comment == "updated a comment"
        assert activity.old_value == "<p>Original comment</p>"
        assert activity.new_value == "<p>Updated comment</p>"

    def test_delete_comment_activity(self):
        """Test delete_comment_activity function"""
        requested_data = json.dumps({"comment_id": "comment_id"})
        issue_activities = []
        
        delete_comment_activity(
            requested_data,
            "{}",
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.verb == "deleted"
        assert activity.comment == "deleted comment"
        assert activity.field == "comment"
        assert activity.issue_comment_id == "comment_id"


@pytest.mark.unit
class TestMainIssueActivityFunctions:
    """Test main issue activity functions"""

    @patch('plane.bgtasks.issue_activities_task.track_name')
    def test_create_issue_activity(self, mock_track_name):
        """Test create_issue_activity function"""
        requested_data = json.dumps({"assignee_ids": ["user1"]})
        current_instance = "{}"
        issue_activities = []
        
        with patch('plane.bgtasks.issue_activities_task.Issue') as MockIssue, \
             patch('plane.bgtasks.issue_activities_task.IssueActivity') as MockIssueActivity:
            
            mock_issue = Mock()
            mock_issue.created_at = "2023-12-15T10:00:00Z"
            mock_issue.created_by_id = "creator_id"
            MockIssue.objects.get.return_value = mock_issue
            
            mock_activity = Mock()
            MockIssueActivity.objects.create.return_value = mock_activity
            
            create_issue_activity(
                requested_data,
                current_instance,
                "issue_id",
                "project_id",
                "workspace_id",
                "actor_id",
                issue_activities,
                "epoch"
            )
            
            # Should create an activity and track assignees if provided
            MockIssueActivity.objects.create.assert_called_once()
            mock_track_name.assert_called_once()  # or track_assignees based on data

    @patch('plane.bgtasks.issue_activities_task.track_priority')
    @patch('plane.bgtasks.issue_activities_task.track_name')
    def test_update_issue_activity_multiple_fields(self, mock_track_name, mock_track_priority):
        """Test update_issue_activity with multiple field changes"""
        requested_data = json.dumps({
            "name": "New Name",
            "priority": "urgent"
        })
        current_instance = json.dumps({
            "name": "Old Name",
            "priority": "low"
        })
        issue_activities = []
        
        update_issue_activity(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        # Should call track functions for both changed fields
        mock_track_name.assert_called_once()
        mock_track_priority.assert_called_once()

    def test_delete_issue_activity(self):
        """Test delete_issue_activity function"""
        requested_data = "{}"
        current_instance = "{}"
        issue_activities = []
        
        delete_issue_activity(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.verb == "deleted"
        assert activity.comment == "deleted issue"
        assert activity.field == "issue"


@pytest.mark.unit
class TestIssueActivityTask:
    """Test the main issue_activity celery task"""

    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    @patch('plane.bgtasks.issue_activities_task.Project')
    @patch('plane.bgtasks.issue_activities_task.Issue')
    @patch('plane.bgtasks.issue_activities_task.IssueActivity')
    def test_issue_activity_task_valid(self, MockIssueActivity, MockIssue, MockProject, mock_is_valid_uuid):
        """Test issue_activity task with valid data"""
        mock_is_valid_uuid.return_value = True
        
        # Mock project
        mock_project = Mock()
        mock_project.workspace_id = "workspace_id"
        MockProject.objects.get.return_value = mock_project
        
        # Mock issue
        mock_issue = Mock()
        MockIssue.objects.filter.return_value.first.return_value = mock_issue
        
        # Mock activity creation
        MockIssueActivity.objects.bulk_create.return_value = [Mock()]
        
        with patch('plane.bgtasks.issue_activities_task.update_issue_activity') as mock_update:
            result = issue_activity(
                type="issue.activity.updated",
                requested_data='{"name": "New Name"}',
                current_instance='{"name": "Old Name"}',
                issue_id="issue_id",
                actor_id="actor_id",
                project_id="project_id",
                epoch="epoch"
            )
            
            assert result is None  # Function returns None on success
            mock_update.assert_called_once()

    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    def test_issue_activity_task_invalid_project_id(self, mock_is_valid_uuid):
        """Test issue_activity task with invalid project_id"""
        mock_is_valid_uuid.return_value = False
        
        result = issue_activity(
            type="issue.activity.updated",
            requested_data='{"name": "New Name"}',
            current_instance='{"name": "Old Name"}',
            issue_id="issue_id",
            actor_id="actor_id",
            project_id="invalid_project_id",
            epoch="epoch"
        )
        
        # Should return early for invalid project_id
        assert result is None

    @patch('plane.bgtasks.issue_activities_task.notifications')
    @patch('plane.bgtasks.issue_activities_task.IssueActivity')
    @patch('plane.bgtasks.issue_activities_task.is_valid_uuid')
    @patch('plane.bgtasks.issue_activities_task.Project')
    @patch('plane.bgtasks.issue_activities_task.Issue')
    def test_issue_activity_with_notifications(self, MockIssue, MockProject, mock_is_valid_uuid, 
                                       MockIssueActivity, mock_notifications):
        """Test issue_activity task with notifications enabled"""
        mock_is_valid_uuid.return_value = True
        
        # Mock project
        mock_project = Mock()
        mock_project.workspace_id = "workspace_id"
        MockProject.objects.get.return_value = mock_project
        
        # Mock issue
        mock_issue = Mock()
        MockIssue.objects.filter.return_value.first.return_value = mock_issue
        
        # Mock activity creation
        mock_activities = [Mock()]
        MockIssueActivity.objects.bulk_create.return_value = mock_activities
        
        result = issue_activity(
            type="issue.activity.updated",
            requested_data='{"name": "New Name"}',
            current_instance='{"name": "Old Name"}',
            issue_id="issue_id",
            actor_id="actor_id",
            project_id="project_id",
            epoch="epoch",
            notification=True
        )
        
        # Should call notifications
        mock_notifications.delay.assert_called_once()


@pytest.mark.unit
class TestTrackEstimatePoints:
    """Test the track_estimate_points function"""

    @patch('plane.bgtasks.issue_activities_task.EstimatePoint')
    def test_track_estimate_points_with_change(self, MockEstimatePoint):
        """Test track_estimate_points when estimate changes"""
        # Mock estimate points
        old_estimate = Mock()
        old_estimate.id = "old_estimate_id"
        old_estimate.value = 5
        old_estimate.estimate.type = "points"
        
        new_estimate = Mock()
        new_estimate.id = "new_estimate_id"
        new_estimate.value = 8
        new_estimate.estimate.type = "points"
        
        MockEstimatePoint.objects.filter.side_effect = [
            Mock(first=Mock(return_value=old_estimate)),
            Mock(first=Mock(return_value=new_estimate))
        ]
        
        requested_data = {"estimate_point": "new_estimate_id"}
        current_instance = {"estimate_point": "old_estimate_id"}
        issue_activities = []
        
        track_estimate_points(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.field == "estimate_points"
        assert activity.old_value == 5
        assert activity.new_value == 8
        assert activity.old_identifier == "old_estimate_id"
        assert activity.new_identifier == "new_estimate_id"

    @patch('plane.bgtasks.issue_activities_task.EstimatePoint')
    def test_track_estimate_points_to_none(self, MockEstimatePoint):
        """Test track_estimate_points when estimate is set to None"""
        old_estimate = Mock()
        old_estimate.id = "old_estimate_id"
        old_estimate.value = 5
        old_estimate.estimate.type = "points"
        
        MockEstimatePoint.objects.filter.return_value = Mock(first=Mock(return_value=old_estimate))
        MockEstimatePoint.objects.filter.return_value = Mock(first=Mock(return_value=None))
        
        requested_data = {"estimate_point": None}
        current_instance = {"estimate_point": "old_estimate_id"}
        issue_activities = []
        
        track_estimate_points(
            requested_data,
            current_instance,
            "issue_id",
            "project_id",
            "workspace_id",
            "actor_id",
            issue_activities,
            "epoch"
        )
        
        assert len(issue_activities) == 1
        activity = issue_activities[0]
        assert activity.verb == "removed"
        assert activity.old_value == 5
        assert activity.new_value is None